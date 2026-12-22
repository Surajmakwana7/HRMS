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

def form(path, tok, fields, files=(), method="POST"):
    b = uuid.uuid4().hex; out = []
    for k, v in fields.items():
        out.append(f"--{b}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode())
    for name, fn, content in files:
        out.append((f"--{b}\r\nContent-Disposition: form-data; name=\"{name}\"; filename=\"{fn}\"\r\n"
                    f"Content-Type: application/octet-stream\r\n\r\n").encode() + content + b"\r\n")
    out.append(f"--{b}--\r\n".encode())
    r = urllib.request.Request(B + path, data=b"".join(out), method=method,
        headers={"Content-Type": f"multipart/form-data; boundary={b}", "Authorization": tok})
    try:
        with urllib.request.urlopen(r) as f: return f.status, json.loads(f.read())
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read() or b"{}")
        except Exception: return e.code, {}

def check(l, c, e=""):
    global ok_n, fail_n
    if c: ok_n += 1; print(f"  ok   {l} {e}")
    else: fail_n += 1; print(f"  FAIL {l} {e}")

suraj = call("POST","login",None,{"loginOremail":"suraj","password":"suraj@team1"})[1]["token"]
admin = call("POST","login",None,{"loginOremail":"admin","password":"admin12345"})[1]["token"]
SURAJ, ADMIN = 4, 1

# ---- the leak: an intern must not read the admin's vault
code, res = call("GET", f"get-credential/?id={ADMIN}", suraj)
rows = res.get("rows", [])
check("intern cannot read the admin's vault", all(r.get("owner_id") == SURAJ for r in rows),
      f"{len(rows)} rows, owners={{{','.join(str(r.get('owner_id')) for r in rows)}}}")
blob = json.dumps(res)
check("no admin secret in the body", "p4yroll-admin" not in blob and "pr0d-deploy" not in blob)

# ---- own vault
code, res = call("GET", f"get-credential/?id={SURAJ}", suraj)
own = res.get("rows", [])
check("own vault lists", code == 200 and len(own) == 3, f"n={len(own)}")
r0 = own[0]
for key in ("title", "type", "text", "project", "employee", "pinned", "credential_file_url"):
    check(f"row carries {key}", key in r0, repr(r0.get(key))[:40] if key != "text" else "")
check("type is never null", all(r.get("type") for r in own))
check("text parses as json", all(isinstance(json.loads(r["text"]), dict) for r in own))

# ---- shared tab
code, res = call("GET", "shared-credential-list", suraj)
shared = res.get("rows", [])
check("shared tab shows what was shared", code == 200 and len(shared) == 1,
      shared[0]["credential"]["title"] if shared else "none")
s0 = shared[0] if shared else {}
check("share row is wrapped", s0.get("shared") is True and isinstance(s0.get("credential"), dict))
check("wrapped credential has a type", bool(s0.get("credential", {}).get("type")),
      s0.get("credential", {}).get("type"))
check("wrapped credential names its owner",
      bool(s0.get("credential", {}).get("employee", {}).get("first_name")),
      s0.get("credential", {}).get("employee", {}).get("first_name"))
check("share id differs from the credential id",
      s0.get("id") != s0.get("credential", {}).get("id"),
      f"share={s0.get('id')} credential={s0.get('credential', {}).get('id')}")

# pinning a shared credential goes by the share id
call("PUT", "pin-credential-sharing/", suraj, {"id": s0["id"], "pinned": True})
again = call("GET", "shared-credential-list", suraj)[1]["rows"][0]
check("shared pin by share id", again["pinned"] is True)
call("PUT", "pin-credential-sharing/", suraj, {"id": s0["id"], "pinned": False})
check("shared unpin",
      call("GET", "shared-credential-list", suraj)[1]["rows"][0]["pinned"] is False)
check("cannot pin someone else's share",
      call("PUT", "pin-credential-sharing/", admin, {"id": s0["id"], "pinned": True})[0] == 404)

# ---- pin honours the value sent, not a toggle
cid = own[0]["id"]
call("PUT", "pin-credential/", suraj, {"id": cid, "pinned": True})
call("PUT", "pin-credential/", suraj, {"id": cid, "pinned": True})   # repeat must not unpin
rows = call("GET", f"get-credential/?id={SURAJ}", suraj)[1]["rows"]
check("pin is idempotent", next(r["pinned"] for r in rows if r["id"] == cid))
check("pinning is per viewer",
      not any(r["pinned"] for r in call("GET", f"get-credential/?id={SURAJ}", admin)[1]["rows"]))
call("PUT", "pin-credential/", suraj, {"id": cid, "pinned": False})
rows = call("GET", f"get-credential/?id={SURAJ}", suraj)[1]["rows"]
check("unpin", not next(r["pinned"] for r in rows if r["id"] == cid))

# ---- create via multipart, with an attachment
code, res = form("create-credential/", suraj, {
    "title": "Test vault entry", "type": "website",
    "text": json.dumps({"title": "Test vault entry", "url": "https://t.example.com",
                        "username": "u", "password": "p"}),
    "url": "https://t.example.com", "employee_id": SURAJ,
}, files=[("credential_file", "key.txt", b"an attached key")])
new = res.get("credential", {})
check("create (multipart + file)", code == 200 and new.get("id"), f"-> {code}")
check("attachment url returned", bool(new.get("credential_file_url")),
      str(new.get("credential_file_url"))[:40])
nid = new.get("id")

# ---- update
if nid:
    code, res = form(f"update-credential/{nid}", suraj,
                     {"title": "Test vault entry (edited)", "type": "website",
                      "text": json.dumps({"title": "Test vault entry (edited)"})},
                     method="PUT")
    check("update", code == 200 and res["credential"]["title"] == "Test vault entry (edited)")

    # ---- share with the admin, then read it back from their shared tab
    code, res = call("POST", "share-credential/", suraj,
                     {"credential_id": nid, "employee_id": SURAJ,
                      "share_credential_employee_id": [ADMIN]})
    check("share", code == 200)
    admin_shared = call("GET", "shared-credential-list", admin)[1].get("rows", [])
    check("appears in the admin's shared tab",
          any(r["credential"]["id"] == nid for r in admin_shared))

    sharings = next((r["credential"]["credential_sharings"]
                     for r in admin_shared if r["credential"]["id"] == nid), [])
    check("credential_sharings shape",
          bool(sharings) and all(k in sharings[0] for k in
                                 ("id", "share_credential_employee_id", "employee")))

    # a recipient without edit rights may not edit or re-share
    code, _ = form(f"update-credential/{nid}", admin, {"title": "hijacked"}, method="PUT")
    check("recipient cannot edit without rights", code == 403, f"-> {code}")

    # ---- remove access by the share row's own id
    if sharings:
        code, res = call("POST", f"remove-credential-access/{sharings[0]['id']}", suraj,
                       {"credential_id": nid})
        after = call("GET", "shared-credential-list", admin)[1].get("rows", [])
        check("remove access",
              code == 200 and not any(r["credential"]["id"] == nid for r in after))

    # ---- delete, and clean up
    code, _del = call("DELETE", "delete-credential", suraj, {"id": nid})
    left = call("GET", f"get-credential/?id={SURAJ}", suraj)[1]["rows"]
    check("delete", code == 200 and not any(r["id"] == nid for r in left))
    check("delete returns the id, not the record",
          isinstance(_del.get("credential"), int), repr(_del.get("credential")))
    check("cleaned up after itself", len(left) == 3, f"n={len(left)}")

print(f"\n=== credentials: {ok_n} ok, {fail_n} failed ===")
raise SystemExit(1 if fail_n else 0)
