import json, urllib.request, urllib.error, uuid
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
        except Exception: return e.code, {}
def upload(dtype, uid, tok, name=None):
    b = uuid.uuid4().hex; out = []
    if name:
        out.append(f"--{b}\r\nContent-Disposition: form-data; name=\"document_name\"\r\n\r\n{name}\r\n".encode())
    out.append((f"--{b}\r\nContent-Disposition: form-data; name=\"document\"; "
                f"filename=\"scan.png\"\r\nContent-Type: image/png\r\n\r\n").encode())
    out.append(b"\x89PNG\r\n\x1a\n" + b"\x00" * 64 + b"\r\n")
    out.append(f"--{b}--\r\n".encode())
    r = urllib.request.Request(B + f"document-upload/{dtype}/{uid}", data=b"".join(out), method="POST",
        headers={"Content-Type": f"multipart/form-data; boundary={b}", "Authorization": f"Bearer {tok}"})
    try:
        with urllib.request.urlopen(r) as f: return f.status
    except urllib.error.HTTPError as e: return e.code

def check(l, c, e=""):
    global ok_n, fail_n
    if c: ok_n += 1; print(f"  ok   {l} {e}")
    else: fail_n += 1; print(f"  FAIL {l} {e}")

SLOTS = ("aadhar_card", "pan_card", "driving_licence_card", "esic_number",
         "passport_photo", "cheque_photo", "latest_graduation_certificate")
tok = call("POST", "login", None, {"loginOremail": "suraj", "password": "suraj@team1"})[1]["token"]
EID = 4
UID = call("GET", "getuser", tok)[1]["user"]["id"]

for slot in SLOTS:
    check(f"upload {slot}", upload(slot, UID, tok) == 200)
check("upload other", upload("other", UID, tok, name="My certificate") == 200)

code, res = call("GET", f"document/{EID}", tok)
doc = res.get("document")
check("document is an object", isinstance(doc, dict), type(doc).__name__)
for slot in SLOTS:
    check(f"{slot}_url present", bool(doc.get(f"{slot}_url")), str(doc.get(f"{slot}_url"))[-24:])
other = res.get("otherDocument", [])
check("otherDocument is a list", isinstance(other, list) and other, f"n={len(other)}")
if other:
    check("other row keys", all(k in other[0] for k in ("id", "document_name", "url", "document_url")),
          other[0].get("document_name"))

# Deleting a fixed slot is a PUT naming the slot. The employee may no longer
# do it: identity documents are write-once for them, and removing one is an
# HR action. This used to succeed, and the change is deliberate.
code, body = call("PUT", f"document/{EID}", tok, {"document_type": "pan_card", "id": None})
after = call("GET", f"document/{EID}", tok)[1]["document"]
check("the employee cannot delete a filed identity slot",
      body.get("status") is False and after.get("pan_card_url") is not None,
      body.get("message"))
check("and the refusal points at HR", "HR" in (body.get("message") or ""),
      body.get("message"))

# deleting an "other": PUT with its id
if other:
    oid = other[0]["id"]
    code, _ = call("PUT", f"document/{EID}", tok, {"document_type": "other", "id": oid})
    rest = call("GET", f"document/{EID}", tok)[1]["otherDocument"]
    check("other delete", code == 200 and not any(o["id"] == oid for o in rest))

# Clean up: this suite uploads into every slot, and leaving those behind
# would both clutter the real screen and stack duplicates on the next run.
# Teardown goes through the ORM, not the API: identity slots are write-once
# for the employee now, so the owner's token can no longer clear them. That
# is the rule working, not an obstacle to route around in production code.
import subprocess                                                 # noqa: E402

subprocess.run(["../.venv/bin/python", "manage.py", "shell", "-c",
                "from employee_profile.models import Document;"
                f"Document.objects.filter(employee_id={EID}).delete()"],
               capture_output=True, cwd=".")
left = call("GET", f"document/{EID}", tok)[1]
check("cleaned up after itself",
      not any(left["document"].get(f"{s}_url") for s in SLOTS) and not left.get("otherDocument"))

print(f"\n=== documents: {ok_n} ok, {fail_n} failed ===")
raise SystemExit(1 if fail_n else 0)
