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
        except Exception: return e.code, {}
def check(l, c, e=""):
    global ok_n, fail_n
    if c: ok_n += 1; print(f"  ok   {l} {e}")
    else: fail_n += 1; print(f"  FAIL {l} {e}")

admin = call("POST","login",None,{"loginOremail":"admin","password":"admin12345"})[1]["token"]
suraj = call("POST","login",None,{"loginOremail":"suraj","password":"suraj@team1"})[1]["token"]

# ---- the recruitment pipeline is not for everyone
code, res = call("GET", "interview", suraj)
check("an intern sees no candidates", not res.get("rows"), f"n={len(res.get('rows', []))}")
check("nor any count", not call("GET", "interviewCount", suraj)[1].get("count"))
blob = json.dumps(call("GET", "interview", suraj)[1])
check("no candidate detail leaks", "example.com" not in blob)

# ---- create, the way the dialog posts it
payload = {
    "candidate_name": "Test Candidate", "name": "Test Candidate",
    "email": "test.candidate@example.com", "status": "Shortlisted",
    "interview_date": "2027-03-11", "interview_time": "03:13 PM",
    "contact_number": "9876500000", "main_technology": "Go",
    "mode_of_interview": "online", "mode_of_interview_details": "Screen",
    "employee_id": 1, "expected_date_of_joining": "2027-04-01",
    "current_ctc": 0, "expected_ctc": 0, "experience": "2",
}
code, res = call("POST", "create-interview", admin, payload)
iv = res.get("interview") or {}
IID = iv.get("id")
check("create", code == 200 and IID, f"-> {code}")
check("a 12-hour clock time is accepted", iv.get("interview_time") == "15:13:00",
      iv.get("interview_time"))
check("status is stored as its label", iv.get("status") == "Shortlisted", iv.get("status"))

# ---- the table's own field names
rows = call("GET", "interview", admin)[1]["rows"]
row = next((r for r in rows if r["id"] == IID), {})
check("row carries candidate_name", row.get("candidate_name") == "Test Candidate")
check("interviewer is a nested employee",
      isinstance(row.get("employee"), dict) and row["employee"].get("first_name"),
      str(row.get("employee"))[:40])
check("email column field present", "candidate_email_sent_at" in row)

# ---- upcoming vs past split
past_ids = [r["id"] for r in call("GET", "past-interview", admin)[1]["rows"]]
check("a future interview is not in the past tab", IID not in past_ids)
call("PUT", f"update-interview/{IID}", admin, {"interview_date": "2020-01-01"})
past_ids = [r["id"] for r in call("GET", "past-interview", admin)[1]["rows"]]
up_ids = [r["id"] for r in call("GET", "interview", admin)[1]["rows"]]
check("a past date moves it to the past tab", IID in past_ids and IID not in up_ids)
call("PUT", f"update-interview/{IID}", admin, {"interview_date": "2027-03-11"})

# ---- feedback and the email flag
code, _ = call("PUT", f"feedback-from-employee/{IID}", admin,
               {"status": "Offered", "review": "Strong on concurrency."})
row = next((r for r in call("GET", "interview", admin)[1]["rows"] if r["id"] == IID), {})
check("feedback saved", code == 200 and row.get("status") == "Offered"
      and row.get("review") == "Strong on concurrency.", row.get("status"))

code, _ = call("POST", f"send-interview-email/{IID}", admin, {})
row = next((r for r in call("GET", "interview", admin)[1]["rows"] if r["id"] == IID), {})
check("sending marks the email column", code == 200
      and row.get("candidate_email_sent_at"), str(row.get("candidate_email_sent_at"))[:24])

# ---- delete takes a list, like every other table here
code, _ = call("DELETE", "delete-interview", admin, {"id": [IID]})
left = [r["id"] for r in call("GET", "interview", admin)[1]["rows"]]
check("delete", code == 200 and IID not in left)
check("cleaned up after itself", IID not in left)

print(f"\n=== interviews: {ok_n} ok, {fail_n} failed ===")
raise SystemExit(1 if fail_n else 0)
