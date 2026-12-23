import json
import os,urllib.request,urllib.error,sys,uuid
SUF=uuid.uuid4().hex[:6]
B="http://localhost:8008/api/"
def call(m,p,body=None,tok=None):
    d=json.dumps(body).encode() if body is not None else None
    r=urllib.request.Request(B+p,data=d,method=m,
        headers={"Content-Type":"application/json",**({"Authorization":tok} if tok else {})})
    try:
        with urllib.request.urlopen(r) as f:
            body=f.read()
            return f.status, (json.loads(body) if body.strip() else {})
    except urllib.error.HTTPError as e:
        body=e.read()
        try: return e.code, json.loads(body)
        except Exception: return e.code, {"raw": body[:120].decode("utf8","replace")}
tok=call("POST","login",{"loginOremail":"admin","password":"admin12345"})[1]["token"]
ok=bad=0
def t(label,m,p,body=None,expect=(200,201)):
    global ok,bad
    c,r=call(m,p,body,tok)
    if c in expect: ok+=1; return r
    bad+=1; print(f"  FAIL {label}: {m} /{p} -> {c} {json.dumps(r)[:150]}"); return r

dep=t("dept","POST","department",{"name":f"QA {SUF}"}).get("department",{})
role=t("role","POST","role",{"name":f"Engineer {SUF}","is_access_to_project":True}).get("role",{})
u=t("user","POST","user",{"username":f"riya_{SUF}","password":"riya12345","email":"riya@example.com",
    "first_name":"Riya","last_name":"Shah","employee_code":f"E{SUF}",
    "department_id":dep.get("id"),"role_id":role.get("id")}).get("user",{})
emp_id=u.get("employee_id")
t("emp update","PUT",f"employee/{emp_id}",{"date_of_joining":"2024-02-01","date_of_birth":"1996-05-10","easy_time_id":"5001"})

hol=t("holiday","POST","holidays",{"name":f"Holiday {SUF}","date":"2026-01-26"}).get("data",{})
t("holiday upd","PUT",f"holidays/{hol.get('id')}",{"name":"Republic Day (obs.)"})

lv=t("leave","POST","leave",{"employee_id":emp_id,"leave_date":"2026-01-12","to_date":"2026-01-13",
    "reason":"Family function","reason_type":"leave","description":"Two days",
    "leave_dates":[{"date":"2026-01-12","leaveValue":"fullday"},{"date":"2026-01-13","leaveValue":"halfday"}]}).get("leave",{})
lid=lv.get("id")
t("leave dates","GET",f"leave-dates/{lid}")
t("ack","PUT",f"acknowledge-leave/{lid}",{})
t("approve","PUT",f"update-leave-status/{lid}",{"leave_status":"approved"})
r=t("balance","GET","leave-balance?year=2026")
used=[x for x in r.get("rows",[]) if x.get("employee_id")==emp_id]
print("  leave used ->", used[0]["used"] if used else "none")
t("bal upd","PUT","leave-balance",{"employee_id":emp_id,"year":2026,"allotted":18})
t("recompute","PUT","leave-balance-recompute",{"year":2026})

p=t("project","POST","project",{"title":f"Apollo {SUF}","prefix":"APL","description":"Internal",
    "project_employee":[{"employee_id":emp_id,"role":"Developer"}]}).get("project",{})
pid=p.get("id")
boards=t("boards","GET",f"board?project_id={pid}").get("rows",[])
print("  seeded boards ->",[b["title"] for b in boards])
bid=boards[0]["id"] if boards else None
tk=t("task","POST","task",{"board_id":bid,"title":"Set up CI","description":"GitHub Actions"}).get("task",{})
tid=tk.get("id")
t("assign","POST","task-assignment",{"task_id":tid,"employee_ids":[emp_id]})
t("comment","POST","task-comment",{"task_id":tid,"body":"Starting on this"})
lab=t("label","POST","label",{"name":f"infra {SUF}","colour":"#f60","project_id":pid}).get("label",{})
t("tag","POST","task-label-relations",{"task_id":tid,"label_id":lab.get("id")})
t("move","PUT",f"task/{tid}",{"new_board_id":boards[1]["id"] if len(boards)>1 else bid,"new_index":0})
t("actions","GET",f"task-actions?task_id={tid}")

t("punch in","POST","punch-in-or-out",{})
t("work","POST","start-working-on-project",{"task_id":tid})
t("punch out","POST","punch-in-or-out",{})
t("punch detail","POST","employee-punch-detail",{"emp_code":"5001","start_date":"2026-12-20","end_date":"2026-12-22"})
t("analysis","POST","punch-analysis",{"att_date":"2026-12-22"})
t("monthly","POST","monthly-attendance-report",{"year":2026,"month":12})

iv=t("interview","POST","create-interview",{"name":"Dev Patel","email":"dev@example.com",
    "main_technology":"React","interview_date":"2026-12-30","status":"Shortlisted"}).get("interview",{})
t("iv mail","POST",f"send-interview-email/{iv.get('id')}",{})
t("iv fb","PUT",f"feedback-from-employee/{iv.get('id')}",{"status":"Offered","review":"Strong"})

cr=t("cred","POST","create-credential/",{"title":"AWS root","username":"ops","password":"s3cret","url":"https://aws"}).get("credential",{})
t("share","POST","share-credential/",{"credential_id":cr.get("id"),"employee_ids":[emp_id]})
t("pin","PUT","pin-credential/",{"id":cr.get("id")})

an=t("ann","POST","publicAnnouncement",{"title":f"Office closed {SUF}","description":"26 Jan","is_popup":True}).get("announcement",{})
t("ann read","PUT","read-announcement/",{"id":an.get("id")})
inc=t("incident","POST","incident",{"employee_id":emp_id,"category":"Safety","severity":"low",
    "date_of_incident":"2026-12-01","details":"Trip hazard"}).get("incident",{})
t("inc upd","PUT",f"update-incident/{inc.get('id')}",{"status":"resolved"})

ho=t("handover","POST",f"create_handover_emp_notes/{emp_id}",{"title":"Repo access","notes":"Transfer"}).get("handover",{})
t("ho upd","PUT",f"update_handover_emp_notes/{ho.get('id')}",{"accepted":True})

br=t("brand","POST","brand",{"name":f"Dell {SUF}"}).get("brand",{})
it=t("item","POST","item",{"name":f"Laptop {SUF}"}).get("item",{})
sp=t("supplier","POST","supplier",{"name":f"TechWorld {SUF}"}).get("supplier",{})
md=t("model","POST","model",{"name":f"Latitude {SUF}","brand_id":br.get("id"),"item_id":it.get("id")}).get("model",{})
ast=t("asset","POST","assets",{"asset_code":f"AST-{SUF}","serial_number":f"SN{SUF}","model_id":md.get("id"),
    "brand_id":br.get("id"),"item_id":it.get("id"),"supplier_id":sp.get("id")}).get("asset",{})
t("assign asset","POST","assign-asset",{"id":ast.get("id"),"employee_id":emp_id})

t("addr","POST","address",{"employee_id":emp_id,"address":"12 MG Road","city":"Ahmedabad","address_type":"present"})
t("bank","POST","bankdetails",{"employee_id":emp_id,"bank_name":"HDFC","account_no":"112233","ifsc_code":"HDFC0001"})
t("edu","POST","eduction",{"employee_id":emp_id,"degree":"B.Tech","institution":"NIT","end_year":"2018"})
t("work","POST","work",{"employee_id":emp_id,"company_name":"Infosys","job_title":"Dev","from_date":"2018-07-01"})
t("nom","POST","nominee",{"employee_id":emp_id,"name":"A Shah","relation":"Father"})
t("tech","POST","technology",{"employee_id":emp_id,"name":f"React {SUF}","is_primary":True})

pt=t("party","POST","party",{"title":f"Diwali lunch {SUF}","items":["Thali","Pizza"]}).get("party",{})
t("resp","POST","response-party",{"party_id":pt.get("id"),"item_id":(pt.get("items") or [{}])[0].get("id")})
t("close","POST","close-party",{"party_id":pt.get("id")})
# Feedback is a read-only inbox in the client — list, count and mark-read,
# with no delete — so these rows cannot be cleaned up through the API and
# would pile up on the Feedback screen. Run them with SMOKE_FEEDBACK=1.
if os.environ.get("SMOKE_FEEDBACK"):
    t("fb","POST","create-feedback",{"general_feedback":"Nice tool","wild_zone_idea":"","improvements_osis":"","shoutout":"","employee_id":1})
    t("bug","POST","send-bug-or-suggetions",{"text":"Typo on login","type":"bug"})
t("notify","POST","send-notification-to-employee",{"employee_ids":[emp_id],"title":"Hi","body":"Welcome"})
t("dash","GET","getDetails")
# Clean up what this run created, so the suite can run repeatedly without
# leaving fixtures behind that then show up in the UI's pickers and lists.
if emp_id: t("employee cleanup","DELETE",f"employee/{emp_id}")
if dep.get("id"): t("dept cleanup","DELETE","department",{"id":dep["id"]})
if role.get("id"): t("role cleanup","DELETE","role",{"id":role["id"]})
if u.get("id"): t("user cleanup","DELETE",f"user/{u['id']}")
if pid: t("project cleanup","DELETE","project",{"id":pid})
if iv.get("id"): t("interview cleanup","DELETE","delete-interview",{"id":[iv["id"]]})
if an.get("id"): t("ann cleanup","DELETE","publicAnnouncement",{"id":an["id"]})
if pt.get("id"): t("party cleanup","POST","close-party",{"party_id":pt["id"]})
# The holiday calendar is read by AskHR and shown on the Leave screen, so a
# fixture left here does not just clutter a list: it changes answers.
if hol.get("id"): t("holiday cleanup","DELETE",f"holidays/{hol['id']}")

print(f"\n=== writes: {ok} ok, {bad} failed ===")
sys.exit(1 if bad else 0)
