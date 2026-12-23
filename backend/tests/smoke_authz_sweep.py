"""Can a low-privilege employee write to things that are not theirs?

The pattern this exists to catch has now bitten three times: a screen hides
an action, and the endpoint behind it never checks. The UI is not a security
boundary, so every probe here is an HTTP call made as an Intern against
somebody else's record.

A probe passes when the call is refused OR the side effect did not happen.

Every target is a throwaway this suite creates and removes. An earlier
version probed against real rows and deleted a live project and renamed the
Administrator role to prove the point -- correct finding, unacceptable way to
find it. Nothing here touches data anyone is using.
"""
import json
import subprocess
import sys
import urllib.error
import urllib.request

B = "http://192.168.1.179:8008/api/"
ok_n = fail_n = 0
holes = []


def shell(code):
    """Run ORM setup, and fail loudly: a silent fixture error reads as a
    missing key hundreds of lines later."""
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
    except Exception as exc:                                   # noqa: BLE001
        return 0, {"_error": str(exc)}


def refused(label, method, path, token, body=None):
    """The call must not succeed."""
    global ok_n, fail_n
    code, res = call(method, path, token, body)
    denied = code in (400, 401, 403, 404, 405) or res.get("status") is False
    if denied and not res.get("_html"):
        ok_n += 1
        print(f"  ok   {label} -> {code}")
    else:
        fail_n += 1
        holes.append(f"{method} {path} :: {label}")
        print(f"  HOLE {label} -> {code} {str(res)[:90]}")
    return code


def unchanged(label, method, path, token, body, probe):
    """The call may return 200, but `probe()` must report no change."""
    global ok_n, fail_n
    before = probe()
    call(method, path, token, body)
    after = probe()
    if before == after:
        ok_n += 1
        print(f"  ok   {label} had no effect")
    else:
        fail_n += 1
        holes.append(f"{method} {path} :: {label}")
        print(f"  HOLE {label}: {before!r} -> {after!r}")


SETUP = """
import json
from accounts.models import Employee, Role, Department, User
from workspace.models import Credential, Announcement, Incident
from recruitment.models import Interview
from projects.models import Project, Task, Board

me = Employee.objects.get(pk=4)
role = Role.objects.create(name='ZZ sweep role', is_super_role=True)
dept = Department.objects.create(name='ZZ sweep dept')
user = User.objects.create(username='zz_sweep_target', email='zz_sweep@test.local')
other = Employee.objects.create(first_name='ZZ', last_name='Target',
                                employee_code='ZZ999', role=role, department=dept,
                                user=user, email='zz_sweep@test.local')
cred = Credential.objects.create(title='ZZ sweep credential', owner=other,
                                 type='other', text='{}')
ann = Announcement.objects.create(title='ZZ sweep announcement', description='x')
inc = Incident.objects.create(details='ZZ sweep incident', employee=other,
                              category='other', severity='low')
iv = Interview.objects.create(name='ZZ sweep interview', email='zz@test.local',
                              status='Shortlisted')
proj = Project.objects.create(title='ZZ sweep project', prefix='ZZS', owner=other)
board = Board.objects.create(project=proj, name='To Do', position=0)
task = Task.objects.create(project=proj, board=board, title='ZZ sweep task',
                           position=0)
print(json.dumps({
    'me': me.id, 'other': other.id, 'other_name': 'ZZ Target',
    'credential': cred.id, 'announcement': ann.id, 'incident': inc.id,
    'interview': iv.id, 'project': proj.id, 'task': task.id,
    'admin_role': role.id, 'user': user.id,
}))
"""

TEARDOWN = """
from accounts.models import Employee, Role, Department, User
from workspace.models import Credential, Announcement, Incident
from recruitment.models import Interview
from projects.models import Project, Task, Board
Task.objects.filter(title__startswith='ZZ sweep').delete()
Board.objects.filter(project__title__startswith='ZZ sweep').delete()
Project.objects.filter(title__startswith='ZZ sweep').delete()
Credential.objects.filter(title__startswith='ZZ sweep').delete()
Announcement.objects.filter(title__startswith='ZZ sweep').delete()
Incident.objects.filter(details__startswith='ZZ sweep').delete()
Interview.objects.filter(name__startswith='ZZ sweep').delete()
Employee.objects.filter(employee_code='ZZ999').delete()
User.objects.filter(username='zz_sweep_target').delete()
Role.objects.filter(name='ZZ sweep role').delete()
Department.objects.filter(name='ZZ sweep dept').delete()
print('{}')
"""

shell(TEARDOWN)                       # in case an earlier run died mid-way
targets = shell(SETUP)

token = call("POST", "login", None,
             {"loginOremail": "suraj", "password": "suraj@team1"})[1]["token"]
other = targets["other"]
print(f"probing as suraj (Intern, employee {targets['me']}) "
      f"against {targets['other_name']} (employee {other})\n")

print("-- roles and departments carry access flags")
refused("create a role", "POST", "role", token,
        {"name": "Sweep Admin", "is_super_role": True, "is_access_to_employee": True})
if targets["admin_role"]:
    refused("edit the Administrator role", "PUT", f"role/{targets['admin_role']}", token,
            {"name": "Owned"})
refused("create a department", "POST", "department", token, {"name": "Sweep Dept"})
refused("reassign a reporting line", "POST", "assign_senior/", token,
        {"employee_id": other, "senior_id": targets["me"]})

print("\n-- another employee's identity and documents")
refused("upload a document onto someone else", "POST",
        f"document-upload/aadhar_card/{other}", token, {})
refused("delete someone else's employee record", "DELETE", f"employee/{other}", token)
refused("edit someone else's employee record", "PUT", f"employee/{other}", token,
        {"contact_number": "0000000000"})

print("\n-- credentials: passwords in plain text")
if targets["credential"]:
    cid = targets["credential"]
    def cred_title():
        return shell(f"import json;from workspace.models import Credential;"
                     f"print(json.dumps(Credential.objects.filter(pk={cid})"
                     f".values_list('title', flat=True).first()))")
    unchanged("rewrite someone else's credential", "PUT", f"update-credential/{cid}",
              token, {"title": "OWNED"}, cred_title)
    refused("delete someone else's credential", "DELETE", "delete-credential", token,
            {"id": [cid]})
    refused("share someone else's credential to self", "POST", "share-credential/", token,
            {"credential_id": cid, "share_credential_employee_id": [targets["me"]]})

print("\n-- recruitment, incidents, announcements")
if targets["interview"]:
    refused("delete an interview", "DELETE", "delete-interview", token,
            {"id": [targets["interview"]]})
    refused("edit an interview", "PUT", f"update-interview/{targets['interview']}", token,
            {"name": "Owned"})
if targets["incident"]:
    refused("delete an incident", "PUT", f"delete-incident/{targets['incident']}", token, {})
if targets["announcement"]:
    refused("delete an announcement", "DELETE", "publicAnnouncement", token,
            {"id": targets["announcement"]})
    refused("edit an announcement", "PUT",
            f"publicAnnouncement/{targets['announcement']}", token, {"title": "Owned"})

print("\n-- projects the employee is not on")
if targets["project"]:
    refused("add a board to a foreign project", "POST", "board", token,
            {"project_id": targets["project"], "name": "Owned"})
    refused("create a task on a foreign project", "POST", "task", token,
            {"project_id": targets["project"], "name": "Owned"})
    refused("delete a foreign project", "DELETE", "project", token,
            {"id": targets["project"]})
if targets["task"]:
    refused("edit a foreign task", "PUT", f"task/{targets['task']}", token, {"name": "Owned"})
    refused("comment on a foreign task", "POST", "task-comment", token,
            {"task_id": targets["task"], "comment": "owned"})
    refused("assign a foreign task to self", "POST", "task-assignment", token,
            {"task_id": targets["task"], "employee_id": [targets["me"]]})

print("\n-- leave and attendance belonging to others")
refused("punch everyone out", "POST", "punch-out-all-employee", token, {})
refused("set someone else's leave balance", "PUT", "leave-balance", token,
        {"employee_id": other, "year": 2026, "allotted": 99})
_other_code = shell(f"import json;from accounts.models import Employee;"
                    f"e=Employee.objects.get(pk={other});"
                    f"print(json.dumps(e.employee_code or e.easy_time_id))")
refused("read another employee's punches by emp_code", "POST",
        "employee-punch-detail", token, {"emp_code": _other_code})

shell(TEARDOWN)

print(f"\n=== authz sweep: {ok_n} ok, {fail_n} holes ===")
if holes:
    print("\nholes found:")
    for h in holes:
        print("  -", h)
sys.exit(1 if fail_n else 0)
