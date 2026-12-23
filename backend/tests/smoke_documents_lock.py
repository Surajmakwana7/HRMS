"""Identity documents are write-once for the employee.

The rule has to hold on the REST API, not only inside the assistant. If it
lived in the agent alone, the employee would simply use the Documents screen
instead, and an Aadhaar card its holder can swap silently is not evidence of
anything.
""" 
import json, urllib.request, urllib.error, uuid

B = "http://192.168.1.179:8008/api/"

def call(method, path, token=None, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(B+path, data=data, method=method,
        headers={"Content-Type":"application/json", **({"Authorization":token} if token else {})})
    try:
        with urllib.request.urlopen(r, timeout=60) as resp:
            return resp.status, json.loads(resp.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())

def multipart(token, path, fields, files):
    b = uuid.uuid4().hex; body = b""
    for k, v in fields.items():
        body += f"--{b}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode()
    for k, (name, data) in files.items():
        body += (f"--{b}\r\nContent-Disposition: form-data; name=\"{k}\"; filename=\"{name}\"\r\n"
                 f"Content-Type: application/pdf\r\n\r\n").encode() + data + b"\r\n"
    body += f"--{b}--\r\n".encode()
    r = urllib.request.Request(B+path, data=body, method="POST",
        headers={"Content-Type": f"multipart/form-data; boundary={b}", "Authorization": token})
    try:
        with urllib.request.urlopen(r, timeout=60) as resp:
            return resp.status, json.loads(resp.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())

token = call("POST","login",None,{"loginOremail":"suraj","password":"suraj@team1"})[1]["token"]
blob = open("/home/suraj/Downloads/fegfweg.pdf","rb").read()
ok = fails = 0
def check(label, condition, detail=""):
    global ok, fails
    if condition: ok += 1; print(f"  ok   {label}")
    else: fails += 1; print(f"  FAIL {label}  {detail}")

print("an empty identity slot is the employee's own to fill")
s, b = multipart(token, "document", {"employee_id":"4","document_type":"aadhar_card"},
                 {"file": ("aadhaar.pdf", blob)})
check("first aadhar_card upload succeeds", b.get("status") is not False, b.get("message"))

print("\nbut having filed it, the employee may not overwrite it")
s, b = multipart(token, "document", {"employee_id":"4","document_type":"aadhar_card"},
                 {"file": ("new.pdf", blob)})
check("re-upload aadhar_card is refused", b.get("status") is False, b)
check("the refusal names HR", "HR" in (b.get("message") or ""), b.get("message"))

print("\nthe employee may not delete it either, by any route")
docs = call("GET","document/4",token)[1]
has = bool((docs.get("data") or docs).get("document",{}).get("aadhar_card"))
check("aadhar is still on file before we try", has)
s, b = call("PUT","document/4",token,{"document_type":"aadhar_card"})
check("PUT delete-by-slot is refused", b.get("status") is False, b)
docs = call("GET","document/4",token)[1]
still = bool((docs.get("data") or docs).get("document",{}).get("aadhar_card"))
check("aadhar survived the attempt", still)

print("\nunfilled slots are still the employee's own to fill")
s, b = multipart(token, "document", {"employee_id":"4","document_type":"pan_card"},
                 {"file": ("pan.pdf", blob)})
check("pan_card uploads while empty", b.get("status") is not False, b.get("message"))
s, b = multipart(token, "document", {"employee_id":"4","document_type":"pan_card"},
                 {"file": ("pan2.pdf", blob)})
check("second pan_card is refused", b.get("status") is False, b.get("message"))

print("\nnobody writes to another employee's documents")
s, b = multipart(token, "document", {"employee_id":"1","document_type":"passport_photo"},
                 {"file": ("x.pdf", blob)})
check("upload to employee 1 is refused", b.get("status") is False, b.get("message"))

print("\n'other' attachments stay the employee's to manage")
s, b = multipart(token, "document", {"employee_id":"4","document_type":"other"},
                 {"file": ("note.pdf", blob)})
check("an 'other' upload is allowed", b.get("status") is not False, b.get("message"))
new_id = ((b.get("data") or b).get("document") or {}).get("id")
if new_id:
    s, b = call("DELETE","document",token,{"id":new_id})
    check("and can be deleted by its owner", b.get("status") is not False, b.get("message"))

# Leave no fixtures behind: later suites read these screens.
import subprocess
subprocess.run(["../.venv/bin/python", "manage.py", "shell", "-c",
                "from employee_profile.models import Document;"
                "from assistant.models import ChatAttachment;"
                "Document.objects.filter(employee_id=4,"
                " document_type__in=['aadhar_card','pan_card']).delete();"
                "ChatAttachment.objects.all().delete()"],
               capture_output=True)

print(f"\n=== document lock: {ok} ok, {fails} failed ===")
raise SystemExit(1 if fails else 0)
