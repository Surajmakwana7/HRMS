import json, urllib.request, urllib.error, io, uuid
B = "http://192.168.1.179:8008/api/"
ok_n = fail_n = 0
def call(m, p, tok=None, body=None):
    d = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(B + p, data=d, method=m,
        headers={"Content-Type": "application/json", **({"Authorization": tok} if tok else {})})
    try:
        with urllib.request.urlopen(r) as f:
            return f.status, json.loads(f.read())
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read() or b"{}")
        except Exception: return e.code, {}
def check(label, cond, extra=""):
    global ok_n, fail_n
    if cond: ok_n += 1; print(f"  ok   {label} {extra}")
    else:    fail_n += 1; print(f"  FAIL {label} {extra}")

tok = call("POST", "login", None, {"loginOremail": "suraj", "password": "suraj@team1"})[1]["token"]
EID = 4
UID = EID  # user id only needed for the upload path, fetched below

# ---- the four list-backed tabs: add -> edit -> delete
cases = [
  ("address", "address/{eid}/", "address",
   {"employee_id": EID, "Address_type": "present", "address": "9 Test Lane", "city": "Baroda",
    "district": "Baroda", "state": "Gujarat", "country": "India", "pincode": "390001",
    "google_map_link": "https://maps.example.com/t"},
   {"city": "Vadodara"}, "city", "Vadodara"),
  ("eduction", "eduction/{eid}/", "eduction",
   {"employee_id": EID, "institution": "Test University", "start_year": "2012-06-01",
    "end_year": "2016-05-31", "degree": "B.Sc", "achievements": "Gold medal"},
   {"degree": "M.Sc"}, "degree", "M.Sc"),
  ("work", "work/{eid}/", "work",
   {"employee_id": EID, "company_name": "Testify Ltd", "job_title": "Engineer",
    "from_date": "2018-01-01", "to_date": "2019-12-31", "achievements": "Shipped it",
    "add_by_admin": False},
   {"job_title": "Senior Engineer"}, "job_title", "Senior Engineer"),
  ("nominee", "nominee/{eid}/", "nominee",
   {"employee_id": EID, "name": "Test Nominee", "relation": "Sibling",
    "marital_status": "single", "mobile_number": "9876543210",
    "aadhar_card_number": "1111 2222 3333", "present_address": "9 Test Lane"},
   {"relation": "Spouse"}, "relation", "Spouse"),
]
for noun, listpath, key, add, edit, field, expect in cases:
    code, res = call("POST", noun, tok, add)
    rec = res.get(key) or res.get(noun) or {}
    rid = rec.get("id")
    check(f"{noun} add", code == 200 and rid, f"id={rid}")
    if not rid: continue
    code, res = call("PUT", f"{noun}/{rid}", tok, edit)
    got = (res.get(key) or {}).get(field)
    check(f"{noun} edit", code == 200 and got == expect, f"{field}={got}")
    # ownership must not be transferable through the edit
    call("PUT", f"{noun}/{rid}", tok, {"employee_id": 1})
    still = call("GET", listpath.format(eid=EID), tok)[1]
    rows = still.get("rows") or still.get(key) or []
    check(f"{noun} ownership locked", any(r["id"] == rid for r in rows))
    code, _ = call("DELETE", noun, tok, {"id": [rid]})
    after = call("GET", listpath.format(eid=EID), tok)[1]
    rows = after.get("rows") or after.get(key) or []
    check(f"{noun} delete", code == 200 and not any(r["id"] == rid for r in rows))

# ---- bank details: update sends no employee_id (the page has none)
bank = call("GET", f"bankdetails/{EID}", tok)[1]["bank_details"]
if bank:
    bid = bank[0]["id"]
    code, res = call("PUT", f"bankdetails/{bid}", tok,
                     {"bank_name": "ICICI Bank", "account_no": "50100123456789",
                      "beneficiary_name": "Suraj Kumar", "ifsc_code": "ICIC0000123"})
    check("bank save (no employee_id)", code == 200
          and res.get("bankdetail", {}).get("bank_name") == "ICICI Bank")

# ---- technologies: comma-joined `name-level` on the employee record.
# The slider is 0-5, so the levels here are too; the old fixture used 0-100,
# which pins every slider at maximum on the Technology screen.
import re                                                         # noqa: E402

_before = call("GET", f"employee/{EID}", tok)[1]
_restore = _before.get("technologies"), _before.get("primary_technology")

call("PUT", f"employee/{EID}", tok, {"technologies": "React-5,Django-4"})
code, res = call("GET", f"employee/{EID}", tok)
check("technologies top-level", res.get("technologies") == "React-5,Django-4",
      repr(res.get("technologies")))
check("technologies also under employee",
      res.get("employee", {}).get("technologies") == "React-5,Django-4")
check("every level is within the slider's range",
      all(0 <= int(m) <= 5 for m in re.findall(r"-(\d+)(?:,|$)", res.get("technologies") or "")),
      repr(res.get("technologies")))

# primary_technology is HR-only, so an employee's own PUT must not change it.
_primary = res.get("primary_technology")
call("PUT", f"employee/{EID}", tok, {"primary_technology": "MERN-5"})
code, res = call("GET", f"employee/{EID}", tok)
check("primary_technology is not self-editable",
      res.get("primary_technology") == _primary,
      f"{_primary!r} -> {res.get('primary_technology')!r}")

call("PUT", f"employee/{EID}", tok, {"technologies": _restore[0]})

print(f"\n=== personal writes: {ok_n} ok, {fail_n} failed ===")
raise SystemExit(1 if fail_n else 0)
