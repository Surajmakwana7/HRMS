"""Salary slips: who may publish, who may read, and where the bytes live.

A payslip is the most sensitive file this system holds, so the suite spends
most of its checks on the two things that would make it a leak: the file must
not be reachable without an auth check, and an employee must not be able to
reach anybody's but their own. The static `media/` handler serving it is
probed directly rather than assumed.

Fixtures are a throwaway employee and the year 2031, which nobody is paid in,
so the teardown can delete by year -- files included -- without touching real
data.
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
            raw_body = response.read()
            return response.status, json.loads(raw_body) if raw_body else {}
    except urllib.error.HTTPError as exc:
        raw_body = exc.read()
        try:
            return exc.code, json.loads(raw_body)
        except Exception:                                      # noqa: BLE001
            return exc.code, {"_html": True}


def upload_slip(path, token, filename, content, fields):
    """A multipart publish: the file plus the month it belongs to."""
    boundary = "----paysuite"
    parts = []
    for key, value in fields.items():
        parts.append(f"--{boundary}\r\n"
                     f'Content-Disposition: form-data; name="{key}"\r\n\r\n'
                     f"{value}\r\n".encode())
    parts.append((f"--{boundary}\r\n"
                  f'Content-Disposition: form-data; name="salary_slip"; '
                  f'filename="{filename}"\r\n'
                  "Content-Type: application/pdf\r\n\r\n").encode()
                 + content + b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode())
    request = urllib.request.Request(
        B + path, data=b"".join(parts), method="POST",
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}",
                 "Authorization": token})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return response.status, json.loads(response.read() or b"{}")
    except urllib.error.HTTPError as exc:
        body = exc.read()
        try:
            return exc.code, json.loads(body)
        except Exception:                                      # noqa: BLE001
            return exc.code, {"_html": True}


def raw_url(url, token):
    """A download, by absolute URL -- used to probe `media/` directly."""
    request = urllib.request.Request(
        url, headers={"Authorization": token} if token else {})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return (response.status, response.headers.get("Content-Type", ""),
                    response.headers.get("Content-Disposition", ""),
                    response.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as exc:
        return exc.code, "", "", exc.read().decode("utf-8", "replace")


def raw(path, token):
    return raw_url(B + path, token)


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
role, _ = Role.objects.get_or_create(name='ZZ pay role')
dept, _ = Department.objects.get_or_create(name='ZZ pay dept')
user = User.objects.create(username='zz_pay_outsider', email='zz_pay@test.local')
user.set_password('paysuite123')
user.save()
emp = Employee.objects.create(first_name='ZZ', last_name='Payee',
                              employee_code='ZZPAY1', role=role, department=dept,
                              user=user, email='zz_pay@test.local')
from accounts.models import Employee as E
suraj = E.objects.filter(user__username='suraj').first()
print(json.dumps({'outsider_employee': emp.id, 'suraj_employee': suraj.id}))
"""

TEARDOWN = """
from accounts.models import Employee, Role, Department, User
from payroll.models import SalarySlip
# The bytes go too: a FileField row deleted on its own leaves the file behind,
# and these particular files are payslips.
for row in SalarySlip.objects.filter(year=2031):
    row.file.delete(save=False)
SalarySlip.objects.filter(year=2031).delete()
Employee.objects.filter(employee_code='ZZPAY1').delete()
User.objects.filter(username='zz_pay_outsider').delete()
Role.objects.filter(name='ZZ pay role').delete()
Department.objects.filter(name='ZZ pay dept').delete()
print('{}')
"""

Y = 2031

fixtures = shell(SETUP)
me = fixtures["suraj_employee"]
other = fixtures["outsider_employee"]
try:
    suraj = call("POST", "login", None,
                 {"loginOremail": "suraj", "password": "suraj@team1"})[1]["token"]
    admin = call("POST", "login", None,
                 {"loginOremail": "admin", "password": "admin12345"})[1]["token"]
    outsider = call("POST", "login", None,
                    {"loginOremail": "zz_pay_outsider", "password": "paysuite123"})[1]["token"]

    PDF = b"%PDF-1.4\nZZ test payslip\n%%EOF\n"

    # ------------------------------------------------------------ publishing
    code, res = upload_slip("salary-slip", admin, "march.pdf", PDF,
                            {"employee_id": me, "month": 3, "year": Y,
                             "gross_pay": "90000", "deductions": "12000",
                             "net_pay": "78000", "note": "Includes the bonus."})
    slip = res.get("salary_slip") or {}
    sid = slip.get("id")
    check("HR can publish a slip", code == 200 and sid, f"-> {code} {res}")
    check("it is addressed to the right employee",
          slip.get("employee_id") == me, slip.get("employee_id"))
    check("the period reads as a person would say it",
          slip.get("period_label") == f"March {Y}", slip.get("period_label"))
    check("the amounts come back", str(slip.get("net_pay")) == "78000.00",
          slip.get("net_pay"))
    check("the file name is kept", slip.get("original_name") == "march.pdf")
    check("the size is recorded", slip.get("size") == len(PDF), slip.get("size"))
    check("it is published by somebody", bool(slip.get("published_by")))
    check("it starts unacknowledged", slip.get("acknowledged") is False)
    check("the download is an API route, not a media path",
          slip.get("download_url") == f"/api/salary-slip-download/{sid}",
          slip.get("download_url"))

    # ------------------------------------- the file is NOT publicly reachable
    stored = shell("""
from payroll.models import SalarySlip
import json
row = SalarySlip.objects.filter(year=2031).order_by('id').first()
print(json.dumps({'name': row.file.name, 'path': row.file.path}))
""")
    check("the bytes are stored outside media/",
          "/media/" not in stored["path"] and "/private/" in stored["path"],
          stored["path"])
    code, _, _, _ = raw_url(f"http://localhost:8008/media/{stored['name']}", None)
    check("the static media handler cannot serve it", code in (403, 404),
          f"-> {code}")

    # ------------------------------------------------------------ the download
    code, ctype, disposition, body = raw(f"salary-slip-download/{sid}", suraj)
    check("the employee can download their own slip", code == 200, f"-> {code}")
    check("it downloads rather than renders", "attachment" in disposition,
          disposition)
    check("the filename is the one HR uploaded", "march.pdf" in disposition,
          disposition)
    check("the bytes are the ones uploaded", body.encode() == PDF, body[:40])

    # ------------------------------------------------------------- boundaries
    refused("another employee cannot download it", "GET",
            f"salary-slip-download/{sid}", outsider)
    refused("another employee cannot read its details", "GET",
            f"salary-slip/{sid}", outsider)
    refused("an anonymous caller cannot download it", "GET",
            f"salary-slip-download/{sid}", None)
    rows = call("GET", "salary-slip/", outsider)[1].get("rows", [])
    check("another employee's list does not contain it",
          not any(r["id"] == sid for r in rows))
    code, res = upload_slip("salary-slip", suraj, "forged.pdf", PDF,
                            {"employee_id": other, "month": 4, "year": Y})
    check("an ordinary employee cannot publish a slip",
          res.get("status") is False, f"-> {code} {res}")
    refused("an ordinary employee cannot withdraw one", "DELETE",
            "salary-slip", outsider, {"id": sid})
    refused("HR cannot acknowledge on the employee's behalf", "PUT",
            f"salary-slip-acknowledge/{sid}", admin)

    # ------------------------------------------------------- acknowledgement
    code, res = call("PUT", f"salary-slip-acknowledge/{sid}", suraj)
    slip = res.get("salary_slip") or {}
    check("the employee can mark it received",
          code == 200 and slip.get("acknowledged") is True, f"-> {code} {res}")
    first_time = slip.get("acknowledged_at")
    check("it is timestamped", bool(first_time))
    code, res = call("PUT", f"salary-slip-acknowledge/{sid}", suraj)
    check("acknowledging twice does not move the timestamp",
          (res.get("salary_slip") or {}).get("acknowledged_at") == first_time)

    # HR can now see that it landed -- which is the point of recording it.
    hr_rows = call("GET", f"salary-slip/?year={Y}", admin)[1].get("rows", [])
    hr_row = [r for r in hr_rows if r["id"] == sid]
    check("HR sees everybody's slips", len(hr_row) == 1)
    check("HR can see it was received", hr_row and hr_row[0]["acknowledged"])

    # ---------------------------------------------------------- re-publishing
    REVISED = b"%PDF-1.4\nZZ revised payslip\n%%EOF\n"
    code, res = upload_slip("salary-slip", admin, "march-revised.pdf", REVISED,
                            {"employee_id": me, "month": 3, "year": Y,
                             "net_pay": "79000"})
    slip = res.get("salary_slip") or {}
    check("the same month can be re-published", code == 200, f"-> {code} {res}")
    check("it replaces rather than duplicates", slip.get("id") == sid,
          slip.get("id"))
    check("the new amount took", str(slip.get("net_pay")) == "79000.00",
          slip.get("net_pay"))
    check("a replaced slip needs acknowledging again",
          slip.get("acknowledged") is False)
    code, _, _, body = raw(f"salary-slip-download/{sid}", suraj)
    check("the download serves the new file", body.encode() == REVISED, body[:40])
    rows = call("GET", f"salary-slip/?year={Y}", suraj)[1].get("rows", [])
    check("there is still only one March",
          len([r for r in rows if r["month"] == 3 and r["year"] == Y]) == 1)

    # -------------------------------------------------------------- refusals
    code, res = upload_slip("salary-slip", admin, "payslip.exe", PDF,
                            {"employee_id": me, "month": 5, "year": Y})
    check("an executable is refused", res.get("status") is False, res)
    code, res = upload_slip("salary-slip", admin, "may.pdf", PDF,
                            {"employee_id": me, "month": 13, "year": Y})
    check("month 13 is refused", res.get("status") is False, res)
    code, res = upload_slip("salary-slip", admin, "may.pdf", PDF,
                            {"employee_id": 999999, "month": 5, "year": Y})
    check("an unknown employee is refused", res.get("status") is False, res)
    code, res = upload_slip("salary-slip", admin, "may.pdf", PDF,
                            {"employee_id": me, "month": 5, "year": Y,
                             "net_pay": "quite a lot"})
    check("a non-numeric amount is refused", res.get("status") is False, res)

    # --------------------------------------------------------------- summary
    summary = call("GET", "salary-slip-summary", suraj)[1].get("summary", {})
    check("the employee's own count is summarised", summary.get("mine", 0) >= 1,
          summary)
    check("unacknowledged slips are counted",
          summary.get("unread", 0) >= 1, summary)
    check("the years with slips are listed", Y in (summary.get("years") or []),
          summary.get("years"))

    # ------------------------------------------------------------ withdrawal
    code, res = call("DELETE", "salary-slip", admin, {"id": sid})
    check("HR can withdraw a slip",
          code == 200 and res.get("deleted_id") == sid, f"-> {code} {res}")
    rows = call("GET", f"salary-slip/?year={Y}", suraj)[1].get("rows", [])
    check("a withdrawn slip leaves the employee's list",
          not any(r["id"] == sid for r in rows))
    refused("a withdrawn slip cannot be downloaded", "GET",
            f"salary-slip-download/{sid}", suraj)
finally:
    shell(TEARDOWN)

print(f"\n=== salary slips: {ok_n} ok, {fail_n} failed ===")
sys.exit(1 if fail_n else 0)
