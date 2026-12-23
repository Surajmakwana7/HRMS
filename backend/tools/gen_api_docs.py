"""Regenerate HANDOVER/API.md and the Postman collection from the live URL
configuration, so the handover cannot drift from the code.

    cd backend && ../.venv/bin/python tools/gen_api_docs.py

Route list, HTTP methods and descriptions come from `surhrms_api/api_urls.py`
and the view docstrings. Anything a docstring does not cover lives in
`tools/api_descriptions.py`, next to the example bodies (which are copied from
the passing smoke suites, so they are known to work).
"""
import os, json, re, sys, inspect
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, "backend"))
sys.path.insert(0, HERE)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "surhrms_api.settings")
import django; django.setup()
from surhrms_api import api_urls

src = open(os.path.join(ROOT, "backend/surhrms_api/api_urls.py")).read()
# section headings in order, mapped to the path that follows
sections, cur = {}, "Misc"
for line in src.splitlines():
    m = re.match(r"\s*#\s*-+\s*(.+?)\s*$", line)
    if m:
        cur = m.group(1).strip().title()
        continue
    p = re.match(r'\s*path\("([^"]*)"', line)
    if p:
        sections[p.group(1)] = cur

def info(cb):
    cls = getattr(cb, "cls", None) or getattr(cb, "view_class", None)
    if cls is not None:
        methods = [m.upper() for m in cls.http_method_names
                   if m != "options" and hasattr(cls, m)]
        if not methods:  # @api_view wrapper
            methods = [m.upper() for m in cls.http_method_names if m != "options"]
        doc = inspect.getdoc(cb) or inspect.getdoc(cls) or ""
    else:
        methods, doc = ["GET"], inspect.getdoc(cb) or ""
    if doc.startswith("Intentionally"):
        doc = ""
    return sorted(set(methods)), doc

def sample_path(p):
    return re.sub(r"<[^:>]+:([^>]+)>", r"{{\1}}", re.sub(r"<str:(\w+)>", r"{{\1}}", p))

rows = []
for pat in api_urls.urlpatterns:
    raw = str(pat.pattern)
    m, doc = info(pat.callback)
    rows.append({"path": raw, "methods": m, "doc": doc,
                 "section": sections.get(raw, "Misc"),
                 "name": pat.callback.__name__})


from api_descriptions import DESC, BODIES, MULTIPART, QUERY, BEARER

OUT = os.path.join(ROOT, "HANDOVER")
os.makedirs(OUT + "/postman", exist_ok=True)


def pretty(p):
    return re.sub(r"<[^:>]+:(\w+)>", r"{\1}", p)

ORDER = ["Auth","Employees","Departments","Roles","Users + Dashboard","Employee Profile",
         "Leave","Attendance","Projects","Interviews","Credentials","Announcements",
         "Incidents","Handover","Notifications","Assistant","Knowledge Transfer",
         "Timesheet","Salary Slips",
         "Feedback","Party",
         "Inventory","Audit Log","Misc"]

for r in rows:
    r["pp"] = pretty(r["path"])
    r["desc"] = r["doc"] or DESC.get(r["pp"], "")
    r["multipart"] = MULTIPART.get(r["pp"])

missing = [r["pp"] for r in rows if not r["desc"]]
if missing:
    print("NO DESCRIPTION:", missing)

def url_obj(pp, query=None):
    q = QUERY.get(pp)
    segs = [s for s in pp.split("/") if s != ""]
    raw = "{{base_url}}/" + pp
    u = {"raw": raw, "host": ["{{base_url}}"],
         "path": [re.sub(r"\{(\w+)\}", r":\1", s) for s in segs]}
    if q:
        u["query"] = [{"key": k, "value": v} for k, v in q.items()]
        u["raw"] = raw + "?" + "&".join(f"{k}={v}" for k, v in q.items())
    vars = [{"key": m, "value": "1"} for m in re.findall(r"\{(\w+)\}", pp)]
    if vars:
        u["variable"] = vars
        u["raw"] = "{{base_url}}/" + re.sub(r"\{(\w+)\}", r":\1", pp) + (
            "?" + "&".join(f"{k}={v}" for k, v in q.items()) if q else "")
    return u

# A multipart field is a file when it is named like one. The alternative --
# a hand-kept list -- silently mislabelled `document`, `credential_file` and
# `comment_file` as text fields, which makes the request unusable on import.
FILE_FIELD_NAMES = {"file", "image", "logo", "cv", "document", "salary_slip"}


def _is_file_field(name):
    return name in FILE_FIELD_NAMES or name.endswith("_file")


def req(method, r):
    pp, head = r["pp"], []
    mp = r["multipart"]
    auth = "Bearer {{token}}" if pp in BEARER else "{{token}}"
    head.append({"key": "Authorization", "value": auth})
    item = {"name": f"{method} /{pp}", "request": {
        "method": method, "header": head,
        "url": url_obj(pp),
        "description": r["desc"] or ""}}
    if pp == "login":
        item["request"]["header"] = [{"key": "Content-Type", "value": "application/json"}]
        item["event"] = [{"listen": "test", "script": {"type": "text/javascript", "exec": [
            "// Stores the token so every other request in this collection works.",
            "const b = pm.response.json();",
            "if (b.token) { pm.collectionVariables.set('token', b.token); }",
            "pm.test('logged in', () => pm.expect(b.token).to.be.a('string'));"]}}]
    if method in ("POST", "PUT", "PATCH", "DELETE"):
        # An explicit body for this exact (method, path) wins: a route whose
        # POST is multipart may still take a JSON body on DELETE.
        if mp and (method, pp) not in BODIES:
            item["request"]["body"] = {"mode": "formdata", "formdata": [
                ({"key": f, "type": "file", "src": []} if _is_file_field(f)
                 else {"key": f, "type": "text", "value": ""}) for f in mp]}
        else:
            body = BODIES.get((method, pp))
            if body is not None:
                head.append({"key": "Content-Type", "value": "application/json"})
                item["request"]["body"] = {"mode": "raw", "raw": json.dumps(body, indent=2),
                                           "options": {"raw": {"language": "json"}}}
    return item

folders = {}
for r in rows:
    for m in r["methods"]:
        folders.setdefault(r["section"], []).append(req(m, r))

coll = {
 "info": {"name": "SURHRMS API",
   "description": ("Every endpoint on the SURHRMS backend (`/api`), grouped the way the URL "
     "file groups them.\n\n"
     "**Start with `Auth > POST /login`.** Its test script stores the token in the collection "
     "variable `token`, which every other request sends.\n\n"
     "Two things that surprise people:\n\n"
     "1. The auth header is the **bare token** (`Authorization: <token>`), not `Bearer <token>`. "
     "Five legacy upload routes are the exception and do send `Bearer`; multipart on its own does "
     "NOT imply it. Both are already set correctly per request.\n"
     "2. A **business failure returns HTTP 200** with `status: false` and a `message`. Only "
     "authentication failures return 401, because the web client treats any 401 as an expired "
     "session and logs the user out.\n\n"
     "Path parameters are Postman path variables — set them in the request's *Params* tab.\n\n"
     "Generated from `backend/surhrms_api/api_urls.py`. Example bodies are taken from the "
     "passing smoke suites, so they are known to work."),
   "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"},
 "item": [{"name": s, "item": folders[s]} for s in ORDER if s in folders],
 "variable": [{"key": "base_url", "value": "http://localhost:8008/api"},
              {"key": "token", "value": ""}],
}
json.dump(coll, open(OUT + "/postman/SURHRMS.postman_collection.json", "w"), indent=1)

env = {"name": "SURHRMS — local", "values": [
 {"key": "base_url", "value": "http://localhost:8008/api", "enabled": True},
 {"key": "token", "value": "", "enabled": True},
 {"key": "username", "value": "admin", "enabled": True},
 {"key": "password", "value": "admin12345", "enabled": True},
], "_postman_variable_scope": "environment"}
json.dump(env, open(OUT + "/postman/SURHRMS.local.postman_environment.json", "w"), indent=1)

# ---- API.md
L = ["# SURHRMS API reference", "",
 "Base URL: `http://localhost:8008/api` (LAN: `http://192.168.1.179:8008/api`).",
 "", "Every path below is relative to that base. Import",
 "`postman/SURHRMS.postman_collection.json` to call them.", "",
 "## Before anything else", "",
 "| Rule | Why it matters |",
 "|---|---|",
 "| `Authorization: <token>` — **no `Bearer`** | The recovered client sends the bare token. Five upload routes are the exception and do send `Bearer` — they are marked below. |",
 "| Response bodies are **flat** — no `{data: ...}` wrapper | `easy-redux-http-call` puts the raw body in `state.data`, so a wrapper would push every field out of reach. |",
 "| A business failure is **HTTP 200** with `status: false` | The client treats *any* 401 as an expired session and logs out. Only auth failures may 401. |",
 "| Lists return `{rows, count}` with a **0-based `page`** | The client's pagination middleware treats `page === 0` as a fresh load. |",
 "| Errors are `{\"error\": {\"message\": \"...\"}}` plus a top-level `message` | Some screens read the raw body, others read through the redux wrapper. Both depths are populated. |",
 "| Deletes return `deleted_id` | `deleteAction(id)` matches the row to drop by that id. |",
 "| Identity for AskHR comes from the token | There is deliberately no employee id parameter on `/assistant/chat`. |",
 "", f"{len(rows)} routes.", ""]
for s in ORDER:
    rs = [r for r in rows if r["section"] == s]
    if not rs: continue
    L += [f"## {s}", "", "| Method | Path | What it does |", "|---|---|---|"]
    for r in rs:
        d = (r["desc"] or "").replace("\n", " ").replace("|", "\\|")
        if r["multipart"]:
            d += (" **multipart/form-data** (fields: "
                  + ", ".join(f"`{x}`" for x in r["multipart"])
                  + ")."
                  + (" Sent with `Authorization: Bearer <token>`, unlike every"
                     " other call." if r["pp"] in BEARER else ""))
        L.append(f"| `{' '.join(r['methods'])}` | `/{r['pp']}` | {d} |")
    L.append("")
open(OUT + "/API.md", "w").write("\n".join(L))
print("routes", len(rows), "requests", sum(len(v) for v in folders.values()))
