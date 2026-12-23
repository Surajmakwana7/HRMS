"""Timesheets: the month lifecycle, and the locks around it.

The whole value of a timesheet is that a submitted month stops moving, so
most of what is probed here is a write that should be refused: after
submission, after approval, by somebody else, by HR writing hours for an
employee, by an employee approving themselves. Every one is a real HTTP call,
because the UI hiding a button has never been a boundary.

Fixtures are a throwaway employee and the year 2031, which nobody works in,
so the teardown can delete by year without touching real data.
"""
import json
import subprocess
import sys
import urllib.error
import urllib.request

B = "http://localhost:8008/api/"
ok_n = fail_n = 0


def shell(code):
    run = subprocess.run(["../.venv/bin/python", "manage.py", "shell", "-c", code],
                         capture_output=True, text=True)
    out = run.stdout.strip()
    if run.returncode or not out:
        print(run.stderr.strip()[-1200:] or "(no output)")
        raise SystemExit("fixture setup failed")
    return json.loads(out.splitlines()[-1])


def call(method, path, token=None, body=None):
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(
        B + path, data=data, method=method,
        headers={"Content-Type": "application/json",
                 **({"Authorization": token} if token else {})})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            raw = response.read()
            return response.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        raw = exc.read()
        try:
            return exc.code, json.loads(raw)
        except Exception:                                      # noqa: BLE001
            return exc.code, {"_html": True}


def upload(path, token, filename, content):
    boundary = "----ktsuite"
    body = (f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'
            "Content-Type: text/plain\r\n\r\n").encode() + content + \
        f"\r\n--{boundary}--\r\n".encode()
    request = urllib.request.Request(
        B + path, data=body, method="POST",
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}",
                 "Authorization": token})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return response.status, json.loads(response.read() or b"{}")
    except urllib.error.HTTPError as exc:
        raw = exc.read()
        try:
            return exc.code, json.loads(raw)
        except Exception:                                      # noqa: BLE001
            return exc.code, {"_html": True}


def raw(path, token):
    """A download, not a JSON body -- the CSV export is the one such route."""
    request = urllib.request.Request(
        B + path, headers={"Authorization": token} if token else {})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return (response.status, response.headers.get("Content-Type", ""),
                    response.headers.get("Content-Disposition", ""),
                    response.read().decode())
    except urllib.error.HTTPError as exc:
        return exc.code, "", "", exc.read().decode()


def check(label, condition, detail=""):
    global ok_n, fail_n
    if condition:
        ok_n += 1
        print(f"  ok   {label}")
    else:
        fail_n += 1
        print(f"  FAIL {label} {detail}")


def refused(label, method, path, token, body=None):
    code, res = call(method, path, token, body)
    denied = code in (400, 401, 403, 404, 405) or res.get("status") is False
    check(label, denied and not res.get("_html"), f"-> {code} {str(res)[:110]}")


SETUP = """
import json
from accounts.models import Employee, Role, Department, User
role, _ = Role.objects.get_or_create(name='ZZ ts role')
dept, _ = Department.objects.get_or_create(name='ZZ ts dept')
user = User.objects.create(username='zz_ts_outsider', email='zz_ts@test.local')
user.set_password('tssuite123')
user.save()
emp = Employee.objects.create(first_name='ZZ', last_name='Sheet',
                              employee_code='ZZTS1', role=role, department=dept,
                              user=user, email='zz_ts@test.local')
print(json.dumps({'outsider_employee': emp.id, 'user': user.id}))
"""

TEARDOWN = """
from accounts.models import Employee, Role, Department, User
from timesheet.models import Timesheet
Timesheet.objects.filter(year=2031).delete()
Timesheet.objects.filter(employee__employee_code='ZZTS1').delete()
Employee.objects.filter(employee_code='ZZTS1').delete()
User.objects.filter(username='zz_ts_outsider').delete()
Role.objects.filter(name='ZZ ts role').delete()
Department.objects.filter(name='ZZ ts dept').delete()
print('{}')
"""

# A year nobody works in, so the suite can own its months outright and the
# teardown can delete them by year without touching real data.
Y = 2031
D1, D2 = f"{Y}-03-04", f"{Y}-03-05"

fixtures = shell(SETUP)
try:
    suraj = call("POST", "login", None,
                 {"loginOremail": "suraj", "password": "suraj@team1"})[1]["token"]
    admin = call("POST", "login", None,
                 {"loginOremail": "admin", "password": "admin12345"})[1]["token"]
    outsider = call("POST", "login", None,
                    {"loginOremail": "zz_ts_outsider", "password": "tssuite123"})[1]["token"]

    # ------------------------------------------------------ opening a month
    code, res = call("POST", "timesheet", suraj, {"year": Y, "month": 3})
    sheet = res.get("timesheet") or {}
    sid = sheet.get("id")
    check("an employee can open a month", code == 200 and sid, f"-> {code} {res}")
    check("it opens as a draft", sheet.get("status") == "draft", sheet.get("status"))
    check("the period reads as a person would say it",
          sheet.get("period_label") == f"March {Y}", sheet.get("period_label"))
    check("a new month has no hours", sheet.get("total_hours") == 0)

    code, res = call("POST", "timesheet", suraj, {"year": Y, "month": 3})
    check("opening the same month twice returns the same sheet",
          (res.get("timesheet") or {}).get("id") == sid)
    refused("month 13 is refused", "POST", "timesheet", suraj,
            {"year": Y, "month": 13})

    # ------------------------------------------------------------- entries
    code, res = call("POST", "timesheet-entry", suraj, {
        "date": D1, "task_title": "Payment gateway retries", "hours": 3.5,
        "work_type": "Development", "description": "Backoff on 5xx."})
    entry = res.get("entry") or {}
    eid = entry.get("id")
    check("a day's work can be logged", code == 200 and eid, f"-> {code} {res}")
    check("the hours come back as a number", entry.get("hours") == 3.5,
          entry.get("hours"))
    check("the entry lands in that month's sheet",
          res.get("timesheet_id") == sid, res.get("timesheet_id"))
    check("the day total is reported back", res.get("day_hours") == 3.5)

    code, res = call("POST", "timesheet-entry", suraj,
                     {"date": D1, "task_title": "Standup", "hours": 0.5,
                      "work_type": "Meeting"})
    check("a second line on the same day adds up", res.get("day_hours") == 4.0,
          res.get("day_hours"))

    refused("an entry with no hours is refused", "POST", "timesheet-entry",
            suraj, {"date": D1, "task_title": "Thinking"})
    refused("an entry with no task is refused", "POST", "timesheet-entry",
            suraj, {"date": D1, "hours": 2})
    refused("negative hours are refused", "POST", "timesheet-entry", suraj,
            {"date": D1, "task_title": "Time travel", "hours": -2})
    refused("a 25-hour day is refused", "POST", "timesheet-entry", suraj,
            {"date": D1, "task_title": "Marathon", "hours": 25})
    refused("a day that would pass 24 hours is refused", "POST",
            "timesheet-entry", suraj,
            {"date": D1, "task_title": "The rest of it", "hours": 21})
    refused("a nonsense date is refused", "POST", "timesheet-entry", suraj,
            {"date": "last tuesday", "task_title": "x", "hours": 1})

    # A date in a month that has no sheet yet opens one: no setup step.
    code, res = call("POST", "timesheet-entry", suraj,
                     {"date": f"{Y}-04-02", "task_title": "April work",
                      "hours": 2})
    april = res.get("timesheet_id")
    check("logging into an unopened month opens it",
          code == 200 and april and april != sid, f"-> {code} {res}")

    # ------------------------------------------------------- reading it back
    code, res = call("GET", f"timesheet/{sid}", suraj)
    sheet = res.get("timesheet") or {}
    check("the month reads back", code == 200 and sheet.get("id") == sid)
    check("hours total across the month", sheet.get("total_hours") == 4.0,
          sheet.get("total_hours"))
    check("entries are grouped day-wise", len(sheet.get("days") or []) == 1,
          sheet.get("days"))
    check("the day carries its own total",
          (sheet.get("days") or [{}])[0].get("hours") == 4.0)
    check("days logged is counted", sheet.get("days_logged") == 1)

    # -------------------------------------------------------- editing a line
    code, res = call("PUT", f"timesheet-entry/{eid}", suraj, {"hours": 2})
    check("an entry can be corrected", code == 200
          and (res.get("entry") or {}).get("hours") == 2.0, f"-> {code} {res}")
    check("the day total follows the correction", res.get("day_hours") == 2.5)
    refused("an entry cannot be moved to another month", "PUT",
            f"timesheet-entry/{eid}", suraj, {"date": f"{Y}-05-04"})
    refused("an entry cannot be emptied of its task", "PUT",
            f"timesheet-entry/{eid}", suraj, {"task_title": "  "})

    # ---------------------------------------------------------------- export
    code, ctype, disposition, csv_body = raw(f"timesheet-export/{sid}", suraj)
    check("the month exports", code == 200, f"-> {code}")
    check("it is served as CSV", ctype.startswith("text/csv"), ctype)
    check("it downloads rather than renders",
          "attachment" in disposition and ".csv" in disposition, disposition)
    lines = [line for line in csv_body.splitlines() if line.strip()]
    check("the CSV has a header row",
          lines and lines[0].startswith("Date,Day,Task"), lines[:1])
    check("every logged line is in it", len(lines) >= 4, len(lines))
    check("the day name is spelled out", "Tuesday" in csv_body,
          csv_body[:120])
    check("the description travels with it", "Backoff on 5xx." in csv_body)
    check("the total is the last row", lines[-1].startswith(",,,,Total,"),
          lines[-1])

    # ------------------------------------------------------------ boundaries
    refused("another employee cannot read the sheet", "GET",
            f"timesheet/{sid}", outsider)
    refused("another employee cannot export it", "GET",
            f"timesheet-export/{sid}", outsider)
    refused("another employee cannot edit its entries", "PUT",
            f"timesheet-entry/{eid}", outsider, {"hours": 9})
    refused("another employee cannot delete its entries", "DELETE",
            f"timesheet-entry/{eid}", outsider)
    refused("an ordinary employee cannot review a sheet", "PUT",
            f"timesheet-review/{sid}", outsider, {"action": "approve"})
    refused("an employee cannot approve their own sheet", "PUT",
            f"timesheet-review/{sid}", suraj, {"action": "approve"})
    refused("an employee cannot reopen their own sheet", "PUT",
            f"timesheet-reopen/{sid}", suraj)
    rows = call("GET", "timesheet/", outsider)[1].get("rows", [])
    check("another employee's list does not contain it",
          not any(r["id"] == sid for r in rows))
    scoped = call("GET", "timesheet/?scope=all", outsider)[1].get("rows", [])
    check("scope=all does nothing for an ordinary employee",
          not any(r["id"] == sid for r in scoped))

    # ------------------------------------------------------------- lifecycle
    code, res = call("PUT", f"timesheet-submit/{sid}", suraj)
    sheet = res.get("timesheet") or {}
    check("a month can be submitted", code == 200
          and sheet.get("status") == "submitted", f"-> {code} {res}")
    check("submission is timestamped", bool(sheet.get("submitted_at")))
    check("a submitted sheet is no longer editable",
          sheet.get("can_edit") is False)

    refused("a submitted month refuses new entries", "POST",
            "timesheet-entry", suraj,
            {"date": D2, "task_title": "Sneaking it in", "hours": 1})
    refused("a submitted month refuses edits to old entries", "PUT",
            f"timesheet-entry/{eid}", suraj, {"hours": 8})
    refused("a submitted month cannot be submitted again", "PUT",
            f"timesheet-submit/{sid}", suraj)
    refused("a submitted month cannot be deleted", "DELETE", "timesheet",
            suraj, {"id": sid})

    # HR sees it waiting, and only HR can act on it.
    all_rows = call("GET", "timesheet/?scope=all", admin)[1].get("rows", [])
    check("HR sees the submitted sheet", any(r["id"] == sid for r in all_rows))
    hr_row = [r for r in all_rows if r["id"] == sid]
    check("HR may review it", hr_row and hr_row[0]["can_review"] is True)
    check("HR may not edit it", hr_row and hr_row[0]["can_edit"] is False)
    summary = call("GET", "timesheet-summary", admin)[1].get("summary", {})
    check("the review queue is counted for HR",
          summary.get("awaiting_review", 0) >= 1, summary)

    code, res = call("PUT", f"timesheet-review/{sid}", admin,
                     {"action": "reject", "note": "Add the incident hours."})
    sheet = res.get("timesheet") or {}
    check("HR can send a sheet back", code == 200
          and sheet.get("status") == "rejected", f"-> {code} {res}")
    check("the reason comes back with it",
          sheet.get("review_note") == "Add the incident hours.")
    # Read back as the employee, not as HR: `can_edit` answers "may the
    # caller edit this", and the answer for HR is always no.
    mine = (call("GET", f"timesheet/{sid}", suraj)[1].get("timesheet") or {})
    check("a rejected sheet is editable again by its owner",
          mine.get("can_edit") is True, mine.get("can_edit"))
    check("but still not by HR", sheet.get("can_edit") is False)

    bell = call("GET", "get-all-notification/", suraj)[1]
    titles = [r.get("title", "") for r in bell.get("all_notification", {}).get("rows", [])]
    check("the employee was told", any("timesheet" in t.lower() for t in titles),
          titles[:4])

    code, res = call("POST", "timesheet-entry", suraj,
                     {"date": D2, "task_title": "Incident 4412", "hours": 3})
    check("a rejected month accepts the fix", code == 200
          and (res.get("entry") or {}).get("id"), f"-> {code} {res}")

    call("PUT", f"timesheet-submit/{sid}", suraj)
    code, res = call("PUT", f"timesheet-review/{sid}", admin, {"action": "approve"})
    check("HR can approve it",
          (res.get("timesheet") or {}).get("status") == "approved", res)
    refused("an approved sheet refuses new entries", "POST", "timesheet-entry",
            suraj, {"date": D2, "task_title": "After the fact", "hours": 1})
    refused("an approved sheet cannot be reviewed again", "PUT",
            f"timesheet-review/{sid}", admin, {"action": "reject"})
    refused("review needs a real action", "PUT", f"timesheet-review/{sid}",
            admin, {"action": "shrug"})

    code, res = call("PUT", f"timesheet-reopen/{sid}", admin)
    check("HR can reopen an approved sheet",
          (res.get("timesheet") or {}).get("status") == "draft", res)

    # --------------------------------------------------------------- delete
    code, res = call("POST", "timesheet", suraj, {"year": Y, "month": 7})
    july = (res.get("timesheet") or {}).get("id")
    refused("an empty month cannot be submitted", "PUT",
            f"timesheet-submit/{july}", suraj)
    code, res = call("DELETE", "timesheet", suraj, {"id": july})
    check("an empty draft can be deleted",
          code == 200 and res.get("deleted_id") == july, f"-> {code} {res}")
    refused("a month with hours on it cannot be deleted", "DELETE",
            "timesheet", suraj, {"id": sid})

    code, res = call("DELETE", f"timesheet-entry/{eid}", suraj)
    check("an entry can be removed while the month is open",
          code == 200 and res.get("deleted_id") == eid, f"-> {code} {res}")

    # ----------------------------------------------------------- unauthorised
    refused("an anonymous caller gets nothing", "GET", "timesheet/", None)
finally:
    shell(TEARDOWN)

print(f"\n=== timesheet: {ok_n} ok, {fail_n} failed ===")
sys.exit(1 if fail_n else 0)
