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

suraj = call("POST","login",None,{"loginOremail":"suraj","password":"suraj@team1"})[1]["token"]
admin = call("POST","login",None,{"loginOremail":"admin","password":"admin12345"})[1]["token"]
SURAJ, ADMIN = 4, 1
FY = 2026

def ledger(tok, emp=SURAJ, year=FY):
    return call("GET", f"excel-leave-employee/{emp}?year={year}", tok)

# ---- shape
code, res = ledger(suraj)
rows = res.get("leaveBalance", [])
check("ledger returns leaveBalance", code == 200 and len(rows) == 12, f"n={len(rows)}")
check("financial year runs April to March",
      (rows[0]["year"], rows[0]["month"]) == (FY, 4)
      and (rows[-1]["year"], rows[-1]["month"]) == (FY + 1, 3),
      f"{rows[0]['month']}..{rows[-1]['month']}")
for key in ("prev_leave_balance", "paid_leave", "leave_taken", "extra_days",
            "paid_days", "leave_balance"):
    check(f"row carries {key}", key in rows[0])
check("numbers are numeric, not strings",
      all(isinstance(r["leave_balance"], (int, float)) for r in rows),
      type(rows[0]["leave_balance"]).__name__)

# ---- the running total has to chain
chained = all(
    abs(rows[i]["prev_leave_balance"] - rows[i - 1]["leave_balance"]) < 1e-9
    for i in range(1, len(rows)))
check("each month opens on the last one's close", chained)
arith = all(
    abs(r["leave_balance"] - (r["prev_leave_balance"] + r["paid_leave"]
                              + r["extra_days"] - r["leave_taken"])) < 1e-9
    for r in rows)
check("balance = prev + paid + extra - taken", arith)

# ---- scoping: a leave ledger is personal
code, res = ledger(suraj, emp=ADMIN)
check("cannot read a colleague's ledger", code == 403, f"-> {code}")
code, res = ledger(admin, emp=SURAJ)
check("people access may read another's", code == 200, f"-> {code}")

# ---- a different financial year is a different ledger
code, res = ledger(suraj, year=FY - 1)
prev_rows = res.get("leaveBalance", [])
check("previous financial year lists", code == 200 and len(prev_rows) == 12)
check("previous year is its own months",
      (prev_rows[0]["year"], prev_rows[0]["month"]) == (FY - 1, 4))
check("no months bleed between years",
      not {(r["year"], r["month"]) for r in prev_rows}
      & {(r["year"], r["month"]) for r in rows})

# ---- approved leave moves the ledger
before = {(r["year"], r["month"]): r["leave_taken"] for r in ledger(suraj)[1]["leaveBalance"]}
code, res = call("POST", "leave", suraj, {
    "employee_id": SURAJ, "leave_date": f"{FY}-11-10", "reason": "ledger test",
    "leave_dates": [{"date": f"{FY}-11-10", "requested_leave_type": "fullday"}],
})
lid = (res.get("leave") or {}).get("id")
check("leave created", code == 200 and lid, f"-> {code}")

if lid:
    mid = ledger(suraj)[1]["leaveBalance"]
    nov = next(r for r in mid if (r["year"], r["month"]) == (FY, 11))
    check("a pending request does not debit the ledger",
          nov["leave_taken"] == before[(FY, 11)], f"taken={nov['leave_taken']}")

    call("PUT", f"update-leave-status/{lid}", admin, {"leave_status": "approved"})
    after = ledger(suraj)[1]["leaveBalance"]
    nov = next(r for r in after if (r["year"], r["month"]) == (FY, 11))
    check("approving debits that month",
          abs(nov["leave_taken"] - (before[(FY, 11)] + 1)) < 1e-9, f"taken={nov['leave_taken']}")
    dec = next(r for r in after if (r["year"], r["month"]) == (FY, 12))
    check("later months carry the change forward",
          abs(dec["prev_leave_balance"] - nov["leave_balance"]) < 1e-9)

    # An employee may only withdraw leave while it is still pending, so an
    # approved one has to be removed by someone with people access.
    check("employee cannot withdraw approved leave",
          call("DELETE", "leave", suraj, {"id": [lid]})[0] == 404)
    call("DELETE", "leave", admin, {"id": [lid]})
    back = ledger(suraj)[1]["leaveBalance"]
    nov = next(r for r in back if (r["year"], r["month"]) == (FY, 11))
    check("cleaned up after itself", nov["leave_taken"] == before[(FY, 11)],
          f"taken={nov['leave_taken']}")

# ---- an extra day worked credits the balance instead of debiting it
base = next(r for r in ledger(suraj)[1]["leaveBalance"] if r["month"] == 10)
code, res = call("POST", "leave", suraj, {
    "employee_id": SURAJ, "leave_date": f"{FY}-10-17", "reason": "extra day test",
    "type": "extra",
    "leave_dates": [{"date": f"{FY}-10-17", "requested_leave_type": "fullday"}],
})
xid = (res.get("leave") or {}).get("id")
check("extra day created", code == 200 and xid, f"-> {code}")
if xid:
    call("PUT", f"update-leave-status/{xid}", admin, {"leave_status": "approved"})
    oct_row = next(r for r in ledger(suraj)[1]["leaveBalance"] if r["month"] == 10)
    check("an extra day credits, not debits",
          abs(oct_row["extra_days"] - (base["extra_days"] + 1)) < 1e-9
          and oct_row["leave_taken"] == base["leave_taken"],
          f"extra={oct_row['extra_days']} taken={oct_row['leave_taken']}")
    check("the credit raises the closing balance",
          abs(oct_row["leave_balance"] - (base["leave_balance"] + 1)) < 1e-9,
          f"{base['leave_balance']} -> {oct_row['leave_balance']}")
    call("DELETE", "leave", admin, {"id": [xid]})
    back = next(r for r in ledger(suraj)[1]["leaveBalance"] if r["month"] == 10)
    check("extra day cleaned up", back["extra_days"] == base["extra_days"])

check("non-numeric employee fails cleanly",
      call("GET", "excel-leave-employee/undefined?year=2026", suraj)[0] == 400)

print(f"\n=== leave balance: {ok_n} ok, {fail_n} failed ===")
raise SystemExit(1 if fail_n else 0)
