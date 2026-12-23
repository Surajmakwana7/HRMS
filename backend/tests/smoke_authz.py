"""Authorization regression suite.

Every check here is a hole that was once open. The pattern that produced them:
list and detail GETs were scoped, but the **mutations** trusted ids and flags
taken from the request body. Each check drives the hole as the low-privilege
employee and asserts it is refused.
"""
import json, urllib.request, urllib.error

B = "http://192.168.1.179:8008/api/"
ok_n = fail_n = 0

def call(m, p, tok=None, body=None):
    d = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(B + p, data=d, method=m,
        headers={"Content-Type": "application/json", **({"Authorization": tok} if tok else {})})
    try:
        with urllib.request.urlopen(r) as f: return f.status, json.loads(f.read())
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read() or b"{}")
        except Exception: return e.code, {"_html": True}

def refused(label, m, p, tok, body=None, allow=(400, 403, 404)):
    """The call must NOT succeed. 500 or HTML is also a failure."""
    global ok_n, fail_n
    code, res = call(m, p, tok, body)
    good = code in allow and not res.get("_html")
    if good: ok_n += 1; print(f"  ok   {label} -> {code}")
    else:    fail_n += 1; print(f"  FAIL {label} -> {code} (expected one of {allow})")
    return code

def allowed(label, m, p, tok, body=None):
    global ok_n, fail_n
    code, _ = call(m, p, tok, body)
    if code == 200: ok_n += 1; print(f"  ok   {label} -> 200")
    else:           fail_n += 1; print(f"  FAIL {label} -> {code} (expected 200)")

suraj = call("POST","login",None,{"loginOremail":"suraj","password":"suraj@team1"})[1]["token"]
admin = call("POST","login",None,{"loginOremail":"admin","password":"admin12345"})[1]["token"]
SURAJ_EMP, ADMIN_EMP, SURAJ_USER, ADMIN_USER = 4, 1, 4, 1

print("-- privilege escalation")
refused("self-grant is_admin",        "PUT", f"user/{SURAJ_USER}", suraj, {"is_admin": True})
refused("self-grant via flag-manage", "PUT", f"user-flag-manage/{SURAJ_USER}", suraj, {"is_admin": True})
refused("de-privilege the admin",     "PUT", f"user-flag-manage/{ADMIN_USER}", suraj, {"is_admin": False})
refused("disable the admin",          "PUT", f"user-flag-manage/{ADMIN_USER}", suraj, {"is_active": False})
refused("take over admin's password", "PUT", f"user/{ADMIN_USER}", suraj, {"password": "hacked123"})
refused("read admin's account",       "GET", f"user/{ADMIN_USER}", suraj)
allowed("but may edit own account",   "PUT", f"user/{SURAJ_USER}", suraj, {"email": "suraj@example.com"})

print("-- leave")
admin_leave = next((r["id"] for r in call("GET", f"leave/{ADMIN_EMP}/", admin)[1].get("rows", [])), None)
if admin_leave:
    refused("approve someone else's leave", "PUT", f"update-leave-status/{admin_leave}", suraj,
            {"leave_status": "approved"})
    refused("edit someone else's leave",    "PUT", "leave", suraj,
            {"id": admin_leave, "reason": "tampered"})
code, res = call("POST", "leave", suraj,
                 {"employee_id": ADMIN_EMP, "leave_date": "2027-06-01", "reason": "not mine",
                  "leave_dates": [{"date": "2027-06-01", "requested_leave_type": "fullday"}]})
booked = res.get("leave") or {}
if code in (400, 403) or booked.get("employee_id") == SURAJ_EMP:
    ok_n += 1; print("  ok   cannot book leave against a colleague")
else:
    fail_n += 1; print(f"  FAIL leave booked against employee {booked.get('employee_id')}")
if booked.get("id"):
    call("DELETE", "leave", admin, {"id": [booked["id"]]})

print("-- attendance")
refused("punch another employee in", "POST", "start-working-on-project", suraj,
        {"employee_id": ADMIN_EMP, "project_id": 1})
refused("punch everyone out",        "POST", "punch-out-all-employee", suraj, {})

print("-- profile: create must not trust a body employee_id")
code, res = call("POST", "address", suraj,
                 {"employee_id": ADMIN_EMP, "address": "planted", "city": "x",
                  "district": "x", "state": "x", "country": "x", "pincode": "1"})
planted = (res.get("address") or {}).get("id")
owner = (res.get("address") or {}).get("employee_id")
if code == 200 and owner == SURAJ_EMP:
    ok_n += 1; print("  ok   create ignores a foreign employee_id (kept as own)")
elif code in (400, 403):
    ok_n += 1; print(f"  ok   create refuses a foreign employee_id -> {code}")
else:
    fail_n += 1; print(f"  FAIL address planted on employee {owner} -> {code}")
if planted:
    call("DELETE", "address", suraj, {"id": [planted]})
    call("DELETE", "address", admin, {"id": [planted]})

print("-- recruitment")
iv = next((r["id"] for r in call("GET", "interview", admin)[1].get("rows", [])), None)
if iv:
    refused("read a candidate via update", "PUT", f"update-interview/{iv}", suraj, {})
    refused("score a candidate",           "PUT", f"feedback-from-employee/{iv}", suraj,
            {"status": "Rejected", "review": "x"})
    refused("mail a candidate",            "POST", f"send-interview-email/{iv}", suraj, {})
    refused("delete a candidate",          "DELETE", "delete-interview", suraj, {"id": [iv]})

print("-- project work is fenced to the people on the project")
mine = {p["project_id"] for p in call("GET", f"show-employee/{SURAJ_EMP}", suraj)[1].get("rows", [])}
all_p = {p["id"] for p in call("GET", "project/", admin)[1].get("rows", [])}
foreign = sorted(all_p - mine)
if foreign:
    f = foreign[0]
    refused("read a board of a project you are not on", "GET", f"board?project_id={f}", suraj)
    fb = call("GET", f"board?project_id={f}", admin)[1].get("rows", [])
    if fb:
        refused("create a task there", "POST", "task", suraj,
                {"project_id": f, "title": "intruder", "task_priority_id": 2,
                 "board_id": fb[0]["id"]})
        ft = [t for b in fb for t in (b.get("project_tasks") or [])]
        if ft:
            refused("read a task there", "GET", f"task/{ft[0]['id']}", suraj)
            refused("edit a task there", "PUT", f"task/{ft[0]['id']}", suraj, {"title": "tampered"})
    allowed("but own project still opens", "GET", f"board?project_id={sorted(mine)[0]}", suraj)

print("-- removing a project member uses the client's own payload")
members = call("GET", "project-employee/?project_id=5", admin)[1].get("rows", [])
if members:
    code, res = call("DELETE", "project-employee", admin, {"id": [members[-1]["id"]]})
    if code == 200 and not res.get("_html"):
        ok_n += 1; print("  ok   remove member -> 200")
        call("POST", "project-employee", admin,
             {"project_id": 5, "project_employee": [
                 {"employee_id": members[-1]["employee_id"], "role": members[-1].get("role") or ""}]})
    else:
        fail_n += 1; print(f"  FAIL remove member -> {code}")

print("-- settings and soft-deleted records")
refused("rewrite the office ip allowlist", "POST", "admin-setting", suraj,
        {"office_ip": "0.0.0.0/0"})
code, res = call("GET", "deleted-employee/", suraj)
if code in (403, 404) or not res.get("rows"):
    ok_n += 1; print(f"  ok   soft-deleted employees withheld -> {code}")
else:
    fail_n += 1; print(f"  FAIL deleted-employee leaked {len(res['rows'])} rows")

print("-- malformed input must not return a stack trace")
for label, m, p, body in [
    ("employee-attendance-data (bad id)", "POST", "employee-attendance-data", {"employee_id": "abc"}),
    ("monthly report (month 99)",         "POST", "monthly-attendance-report", {"year": 2026, "month": 99}),
    ("board (non-numeric project)",       "GET",  "board?project_id=abc", None),
]:
    code, res = call(m, p, suraj, body)
    if res.get("_html") or code >= 500:
        fail_n += 1; print(f"  FAIL {label} -> {code} {'HTML' if res.get('_html') else ''}")
    else:
        ok_n += 1; print(f"  ok   {label} -> {code} (json)")


print("-- an employee may not rewrite their own employment terms")
# This endpoint writes through a ModelSerializer with `exclude`, so every
# field on Employee was writable by its owner -- `role` included, and roles
# carry the access flags. A disallowed field is dropped rather than refused,
# because the Technology screen posts `primary_technology` on every save, so
# the assertion here is on the side effect, not on the status code.
_me = call("GET", "getuser", suraj)[1].get("user", {})
_eid = _me.get("employee_id")
if not _eid:
    fail_n += 1; print("  FAIL could not resolve own employee id")
else:
    def unchanged(label, field, value, read_as=None):
        global ok_n, fail_n
        before = call("GET", f"employee/{_eid}", suraj)[1]
        before = (before.get("employee") or before).get(read_as or field)
        call("PUT", f"employee/{_eid}", suraj, {field: value})
        after = call("GET", f"employee/{_eid}", suraj)[1]
        after = (after.get("employee") or after).get(read_as or field)
        if before == after:
            ok_n += 1; print(f"  ok   {label} ignored (still {after!r})")
        else:
            fail_n += 1; print(f"  FAIL {label} TOOK EFFECT: {before!r} -> {after!r}")

    unchanged("self-promotion to Administrator", "role_id", 1, read_as="role_id")
    unchanged("ending own probation", "in_probation", False)
    unchanged("changing own employee code", "employee_code", "CEO001")
    unchanged("backdating own joining date", "date_of_joining", "2015-01-01")
    unchanged("setting own primary technology", "primary_technology", "MERN-5")

    # The one thing the screen is entitled to write must still work.
    _before = call("GET", f"employee/{_eid}", suraj)[1]
    _before = (_before.get("employee") or _before).get("technologies")
    call("PUT", f"employee/{_eid}", suraj, {"technologies": "Python-5,Django-4"})
    _after = call("GET", f"employee/{_eid}", suraj)[1]
    _after = (_after.get("employee") or _after).get("technologies")
    if _after == "Python-5,Django-4":
        ok_n += 1; print("  ok   own technologies still writable")
    else:
        fail_n += 1; print(f"  FAIL technologies not saved: {_after!r}")
    call("PUT", f"employee/{_eid}", suraj, {"technologies": _before})

print(f"\n=== authz: {ok_n} ok, {fail_n} failed ===")
raise SystemExit(1 if fail_n else 0)
