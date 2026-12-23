"""Knowledge transfer: the flow, and the boundaries around it.

The flow is two-sided on purpose -- a sender requests, a receiver accepts,
and only the receiver can sign it off -- so most of what can go wrong is one
side doing the other side's job. Every one of those is probed here as a real
HTTP call, because the UI hiding a button has never been a boundary.

Fixtures are a throwaway employee this suite creates and removes.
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
role, _ = Role.objects.get_or_create(name='ZZ kt role')
dept, _ = Department.objects.get_or_create(name='ZZ kt dept')
user = User.objects.create(username='zz_kt_outsider', email='zz_kt@test.local')
user.set_password('ktsuite123')
user.save()
emp = Employee.objects.create(first_name='ZZ', last_name='Outsider',
                              employee_code='ZZKT1', role=role, department=dept,
                              user=user, email='zz_kt@test.local')
print(json.dumps({'outsider_employee': emp.id, 'user': user.id}))
"""

TEARDOWN = """
from accounts.models import Employee, Role, Department, User
from knowledge.models import KnowledgeTransfer, KnowledgeTransferFile
# Delete the uploaded bytes too: the rows go, but a FileField leaves the file
# on disk, and a suite that litters media/ every run is its own small mess.
for row in KnowledgeTransferFile.objects.filter(transfer__title__startswith='ZZ KT'):
    row.file.delete(save=False)
KnowledgeTransfer.objects.filter(title__startswith='ZZ KT').delete()
Employee.objects.filter(employee_code='ZZKT1').delete()
User.objects.filter(username='zz_kt_outsider').delete()
Role.objects.filter(name='ZZ kt role').delete()
Department.objects.filter(name='ZZ kt dept').delete()
print('{}')
"""

fixtures = shell(SETUP)
try:
    suraj = call("POST", "login", None,
                 {"loginOremail": "suraj", "password": "suraj@team1"})[1]["token"]
    admin = call("POST", "login", None,
                 {"loginOremail": "admin", "password": "admin12345"})[1]["token"]
    outsider = call("POST", "login", None,
                    {"loginOremail": "zz_kt_outsider", "password": "ktsuite123"})[1]["token"]

    # ---------------------------------------------------------- the flow
    code, res = call("POST", "knowledge-transfer", suraj, {
        "to_employee_id": 1, "title": "ZZ KT Payments service",
        "topic": "Payments", "summary": "How the gateway retries.",
        "code_explanation": "retry() backs off 2^n seconds."})
    kt = res.get("knowledge_transfer") or {}
    kid = kt.get("id")
    check("sender can request a transfer", code == 200 and kid, f"-> {code}")
    check("it starts as requested", kt.get("status") == "requested", kt.get("status"))
    check("sender sees direction=sent", kt.get("direction") == "sent")

    rows = call("GET", "knowledge-transfer/?direction=received", admin)[1].get("rows", [])
    mine = [r for r in rows if r["id"] == kid]
    check("receiver finds it in their received tab", len(mine) == 1)
    check("receiver sees direction=received",
          mine and mine[0]["direction"] == "received")
    check("receiver may respond", mine and mine[0]["can_respond"] is True)
    check("receiver may not edit", mine and mine[0]["can_edit"] is False)

    sent = call("GET", "knowledge-transfer/?direction=sent", suraj)[1].get("rows", [])
    check("sender finds it in their sent tab", any(r["id"] == kid for r in sent))

    summary = call("GET", "knowledge-transfer-summary", admin)[1]
    check("it counts toward the receiver's badge", summary.get("awaiting_me", 0) >= 1,
          summary)

    code, res = upload(f"knowledge-transfer-file/{kid}", suraj, "runbook.txt",
                       b"restart the worker, then drain the queue")
    files = (res.get("knowledge_transfer") or {}).get("files", [])
    check("sender can attach a document", code == 200 and len(files) == 1, f"-> {code}")
    file_id = files[0]["id"] if files else None
    check("the attachment keeps its name",
          files and files[0]["original_name"] == "runbook.txt")

    # -------------------------------------------------------- boundaries
    refused("receiver cannot edit the content", "PUT", f"knowledge-transfer/{kid}",
            admin, {"title": "ZZ KT rewritten by receiver"})
    refused("receiver cannot attach files", "POST", f"knowledge-transfer-file/{kid}",
            admin)
    refused("sender cannot accept their own transfer", "PUT",
            f"knowledge-transfer-respond/{kid}", suraj, {"action": "accept"})
    refused("sender cannot mark it complete", "PUT",
            f"knowledge-transfer-complete/{kid}", suraj)
    refused("cannot complete before accepting", "PUT",
            f"knowledge-transfer-complete/{kid}", admin)
    refused("cannot send a transfer to yourself", "POST", "knowledge-transfer", suraj,
            {"to_employee_id": 4, "title": "ZZ KT self"})
    refused("a transfer needs a title", "POST", "knowledge-transfer", suraj,
            {"to_employee_id": 1, "title": "   "})
    refused("a transfer needs a receiver", "POST", "knowledge-transfer", suraj,
            {"title": "ZZ KT nobody"})

    # An uninvolved employee must not be able to read it, and must not be able
    # to tell whether it exists -- hence 404, not 403.
    code, res = call("GET", f"knowledge-transfer/{kid}", outsider)
    check("an uninvolved employee gets 404, not a leak", code == 404, f"-> {code}")
    rows = call("GET", "knowledge-transfer/", outsider)[1].get("rows", [])
    check("it is absent from an uninvolved employee's list",
          not any(r["id"] == kid for r in rows))
    refused("an uninvolved employee cannot accept it", "PUT",
            f"knowledge-transfer-respond/{kid}", outsider, {"action": "accept"})
    refused("an uninvolved employee cannot delete it", "DELETE",
            f"knowledge-transfer/{kid}", outsider)

    # --------------------------------------------------------- acceptance
    code, res = call("PUT", f"knowledge-transfer-respond/{kid}", admin,
                     {"action": "accept", "note": "Got it, thanks."})
    kt = res.get("knowledge_transfer") or {}
    check("receiver can accept", code == 200 and kt.get("status") == "accepted",
          f"-> {code} {kt.get('status')}")
    check("acceptance is timestamped", bool(kt.get("responded_at")))

    refused("content freezes once accepted", "PUT", f"knowledge-transfer/{kid}",
            suraj, {"title": "ZZ KT edited after acceptance"})
    refused("files cannot be removed once accepted", "DELETE",
            f"knowledge-transfer-file-detail/{file_id}", suraj)
    refused("it cannot be accepted twice", "PUT",
            f"knowledge-transfer-respond/{kid}", admin, {"action": "decline"})

    code, res = upload(f"knowledge-transfer-file/{kid}", suraj, "extra.txt", b"one more")
    check("sender may still add material after acceptance", code == 200, f"-> {code}")

    # --------------------------------------------------------- completion
    code, res = call("PUT", f"knowledge-transfer-complete/{kid}", admin,
                     {"note": "Walked through it on a call."})
    kt = res.get("knowledge_transfer") or {}
    check("receiver can mark it complete",
          code == 200 and kt.get("status") == "completed", f"-> {code}")
    check("completion is timestamped", bool(kt.get("completed_at")))
    refused("a completed transfer cannot be cancelled", "PUT",
            f"knowledge-transfer-cancel/{kid}", suraj)

    # The notifications are the point of the record being two-sided.
    bell = call("GET", "get-all-notification/", suraj)[1]
    titles = [r.get("title", "") for r in bell.get("all_notification", {}).get("rows", [])]
    check("the sender was told it completed",
          any("completed" in t.lower() for t in titles), titles[:4])

    # -------------------------------------------------- a second transfer
    code, res = call("POST", "knowledge-transfer", suraj,
                     {"to_employee_id": 1, "title": "ZZ KT Release process"})
    second = (res.get("knowledge_transfer") or {}).get("id")
    check("a second transfer can be requested", code == 200 and second, f"-> {code}")
    code, res = call("PUT", f"knowledge-transfer-respond/{second}", admin,
                     {"action": "decline", "note": "Not my area."})
    check("receiver can decline",
          (res.get("knowledge_transfer") or {}).get("status") == "declined")

    code, res = call("POST", "knowledge-transfer", suraj,
                     {"to_employee_id": 1, "title": "ZZ KT Cancel me"})
    third = (res.get("knowledge_transfer") or {}).get("id")
    code, res = call("PUT", f"knowledge-transfer-cancel/{third}", suraj)
    check("sender can cancel before acceptance",
          (res.get("knowledge_transfer") or {}).get("status") == "cancelled")

    code, res = call("DELETE", "knowledge-transfer", suraj, {"id": third})
    check("sender can delete their own transfer",
          code == 200 and res.get("deleted_id") == third, f"-> {code} {res}")
    rows = call("GET", "knowledge-transfer/", suraj)[1].get("rows", [])
    check("a deleted transfer leaves the list", not any(r["id"] == third for r in rows))

    # HR keeps the organisation-wide view -- that is what makes it a record.
    all_rows = call("GET", "knowledge-transfer/?scope=all", admin)[1].get("rows", [])
    check("HR can see the whole organisation's transfers",
          any(r["id"] == kid for r in all_rows))
    scoped = call("GET", "knowledge-transfer/?scope=all", outsider)[1].get("rows", [])
    check("scope=all does nothing for an ordinary employee",
          not any(r["id"] == kid for r in scoped))
finally:
    shell(TEARDOWN)

print(f"\n=== knowledge transfer: {ok_n} ok, {fail_n} failed ===")
sys.exit(1 if fail_n else 0)
