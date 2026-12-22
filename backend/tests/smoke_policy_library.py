"""The ingestion engine over HTTP, as the admin panel will drive it.

Uses a throwaway HR account created and removed by the test, so no real
credentials are touched and nobody's access changes.
"""
import json
import subprocess
import urllib.error
import urllib.request
import uuid

B = "http://192.168.1.179:8008/api/"
SAMPLE = "/home/suraj/Downloads/Leave Policy_2026.pdf"
ok_n = fail_n = 0


def check(label, condition, extra=""):
    global ok_n, fail_n
    if condition:
        ok_n += 1
        print(f"  ok   {label}")
    else:
        fail_n += 1
        print(f"  FAIL {label}  {extra}")


def shell(code):
    return subprocess.run(["../.venv/bin/python", "manage.py", "shell", "-c", code],
                          capture_output=True, text=True).stdout.strip()


def call(method, path, token=None, body=None):
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(
        B + path, data=data, method=method,
        headers={"Content-Type": "application/json",
                 **({"Authorization": token} if token else {})})
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            return json.loads(response.read())
    except urllib.error.HTTPError as exc:
        return json.loads(exc.read())


def upload(token, title, path, **fields):
    boundary = uuid.uuid4().hex
    body = b""
    for key, value in dict(title=title, **fields).items():
        body += (f"--{boundary}\r\nContent-Disposition: form-data; "
                 f"name=\"{key}\"\r\n\r\n{value}\r\n").encode()
    body += (f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; "
             f"filename=\"{path.split('/')[-1]}\"\r\n"
             f"Content-Type: application/pdf\r\n\r\n").encode()
    body += open(path, "rb").read() + f"\r\n--{boundary}--\r\n".encode()
    request = urllib.request.Request(
        B + "policy-document/upload", data=body, method="POST",
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}",
                 "Authorization": token})
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            return json.loads(response.read())
    except urllib.error.HTTPError as exc:
        return json.loads(exc.read())


USERNAME = f"policy_test_{uuid.uuid4().hex[:8]}"
shell(f"from accounts.models import User;"
      f"u=User.objects.create(username='{USERNAME}', email='{USERNAME}@test.local',"
      f" is_admin=True, is_active=True);u.set_password('pw@Test1');u.save()")

try:
    token = call("POST", "login", None,
                 {"loginOremail": USERNAME, "password": "pw@Test1"}).get("token")
    check("throwaway HR account can sign in", bool(token))

    body = upload(token, "Ingestion Test Policy", SAMPLE, version="test")
    document = body.get("document") or {}
    check("upload returns a ready document", document.get("status") == "ready", body.get("message"))
    check("pages were counted", document.get("page_count") == 2, document.get("page_count"))
    check("sections were split", body.get("section_count", 0) >= 6, body.get("section_count"))
    doc_id = document.get("id")

    rows = call("GET", "policy-documents", token).get("rows", [])
    check("it appears in the library", any(r["id"] == doc_id for r in rows))

    sections = call("GET", f"policy-document/sections?id={doc_id}", token).get("rows", [])
    check("sections are readable, so a bad answer can be traced",
          any(s["number"] == "6" and "andwich" in s["heading"] for s in sections),
          [s["heading"] for s in sections][:4])
    check("each section carries a resolvable citation",
          all(s["citation"].startswith("Ingestion Test Policy") for s in sections))

    # Replacing supersedes rather than overwrites.
    body = upload(token, "Ingestion Test Policy", SAMPLE, version="test2", id=str(doc_id))
    new_id = (body.get("document") or {}).get("id")
    rows = {r["id"]: r for r in call("GET", "policy-documents", token).get("rows", [])}
    check("replacing creates a new version", new_id and new_id != doc_id)
    check("and retires the old one rather than deleting it",
          rows.get(doc_id, {}).get("is_active") is False and rows[new_id]["is_active"] is True)

    out = call("POST", "policy-document/reingest", token, {"id": new_id})
    check("reingest re-reads the stored file", out.get("section_count", 0) >= 6, out.get("message"))

    out = call("POST", "policy-document/set-active", token, {"id": new_id, "is_active": False})
    check("a policy can be withdrawn", (out.get("document") or {}).get("is_active") is False)

    for victim in (doc_id, new_id):
        out = call("POST", "policy-document/delete", token, {"id": victim})
        check(f"document {victim} deletes", out.get("deleted_id") == victim, out.get("message"))

    # The live library must be exactly what HR uploaded, and nothing of ours.
    rows = call("GET", "policy-documents", token).get("rows", [])
    titles = sorted(r["title"] for r in rows)
    check("library holds only the two real policies",
          titles == ["Employee Handbook", "Leave Policy"], titles)
finally:
    shell(f"from accounts.models import User;"
          f"User.objects.filter(username='{USERNAME}').delete()")
    shell("from assistant.models import PolicyDocument;"
          "PolicyDocument.objects.filter(title='Ingestion Test Policy').delete()")

print(f"\n=== policy library: {ok_n} ok, {fail_n} failed ===")
raise SystemExit(1 if fail_n else 0)
