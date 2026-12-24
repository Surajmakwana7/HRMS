"""AskHR tool layer — direct Django calls, no server and no model.

Run from the backend directory:

    ../.venv/bin/python tests/smoke_assistant.py
"""
import inspect
import os
import sys
from datetime import date, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "surhrms_api.settings")

import django  # noqa: E402

django.setup()

from accounts.models import User  # noqa: E402
from assistant.models import AssistantHandoff, PolicyGap  # noqa: E402
from assistant.tools import build_tools  # noqa: E402
from leave.balance import financial_year_of, recompute  # noqa: E402
from leave.models import Holiday, Leave  # noqa: E402

ok_n = fail_n = 0


def check(label, condition, extra=""):
    global ok_n, fail_n
    if condition:
        ok_n += 1
        print(f"  ok   {label} {extra}")
    else:
        fail_n += 1
        print(f"  FAIL {label} {extra}")


class Req:
    """Just enough request for `core.permissions` and `build_tools`."""

    def __init__(self, user):
        self.user = user


SURAJ_EMPLOYEE_ID = 4

suraj_user = User.objects.get(username="suraj")
admin_user = User.objects.get(username="admin")
suraj = suraj_user.employee
tools = build_tools(Req(suraj_user))
hr_tools = build_tools(Req(admin_user))

check("demo employee is suraj, id 4", suraj.id == SURAJ_EMPLOYEE_ID, f"id={suraj.id}")

# ---- toolset shape and gating
EMPLOYEE_TOOLS = {"get_leave_balance", "get_holidays", "count_working_days",
                  "get_my_attendance", "get_my_profile", "get_my_projects",
                  "get_my_tasks", "apply_leave", "punch", "create_handoff",
                  "log_policy_gap", "list_my_documents", "file_document",
                  "log_timesheet_entry", "get_my_timesheet",
                  "list_my_salary_slips"}
HR_TOOLS = {"list_pending_leave_requests", "query_leave_requests"}

check("employee gets the base tools", set(tools) == EMPLOYEE_TOOLS,
      f"{sorted(set(tools) ^ EMPLOYEE_TOOLS)}")
check("employee gets NO HR tools", not (set(tools) & HR_TOOLS), sorted(set(tools) & HR_TOOLS))
check("admin gets the HR tools", HR_TOOLS <= set(hr_tools), sorted(HR_TOOLS - set(hr_tools)))
check("punch is present and takes a confirmation, not an identity",
      "punch" in tools
      and set(inspect.signature(tools["punch"]).parameters) == {"confirmed"})
check("an unauthenticated request gets no tools at all", build_tools(Req(None)) == {})

# ---- the security property: identity is never a parameter
BANNED = {"employee", "employee_id", "employeeid", "emp_id", "user", "user_id",
          "staff_id", "person_id", "on_behalf_of", "for_employee"}
offenders = []
for name, fn in {**tools, **hr_tools}.items():
    for param in inspect.signature(fn).parameters:
        if param.lower() in BANNED:
            offenders.append(f"{name}({param})")
check("no tool signature accepts an employee id", not offenders, offenders)
check("every tool has a docstring",
      all(inspect.getdoc(f) for f in {**tools, **hr_tools}.values()))

# ---- get_leave_balance agrees with leave/balance.py
fy = financial_year_of(date.today())
balance = tools["get_leave_balance"]()
expected = recompute(suraj, fy)
check("balance is for the current financial year", balance["financial_year"] == fy,
      balance["financial_year_label"])
check("balance lists twelve months", len(balance["months"]) == 12,
      f"n={len(balance['months'])}")
check("balance runs April to March",
      (balance["months"][0]["month"], balance["months"][-1]["month"]) == (4, 3))
check("every month matches recompute()",
      all(abs(row["closing_balance"] - float(src.leave_balance)) < 1e-9
          and abs(row["accrued"] - float(src.paid_leave)) < 1e-9
          and abs(row["leave_taken"] - float(src.leave_taken)) < 1e-9
          for row, src in zip(balance["months"], expected)))
today = date.today()
current = next(r for r in expected if (r.year, r.month) == (today.year, today.month))
check("current balance is this month's closing balance",
      abs(balance["current_balance_days"] - float(current.leave_balance)) < 1e-9,
      f"{balance['current_balance_days']}")
check("accrual is 1.5 days a month", balance["accrual_per_month_days"] == 1.5)

# ---- holidays
holidays = tools["get_holidays"]()
check("holidays come back for this year", holidays["year"] == today.year
      and isinstance(holidays["holidays"], list), f"n={holidays['count']}")
check("holiday rows carry date, name and weekday",
      all({"date", "name", "weekday"} <= set(h) for h in holidays["holidays"]))
check("duplicate calendar entries are collapsed",
      len({h["date"] + h["name"] for h in holidays["holidays"]}) == holidays["count"])
jan = tools["get_holidays"](year=today.year, month=1)
check("a month can be asked for on its own",
      all(h["date"][5:7] == "01" for h in jan["holidays"]), f"n={jan['count']}")

# ---- count_working_days
sat = date(2026, 1, 3)       # Saturday
while sat.weekday() != 5:
    sat += timedelta(days=1)
span = tools["count_working_days"](sat.isoformat(), (sat + timedelta(days=1)).isoformat())
check("a weekend counts as zero working days", span["working_days"] == 0,
      f"{sat} + 1")
check("the weekend days are reported as excluded",
      all(x["why"] == "weekly off" for x in span["excluded"]) and len(span["excluded"]) == 2)

mon = sat + timedelta(days=2)
week = tools["count_working_days"](mon.isoformat(), (mon + timedelta(days=6)).isoformat())
holiday_dates = {h.date for h in Holiday.objects.filter(
    is_active=True, date__gte=mon, date__lte=mon + timedelta(days=6))}
expected_days = sum(1 for i in range(7)
                    if (mon + timedelta(days=i)).weekday() < 5
                    and (mon + timedelta(days=i)) not in holiday_dates)
check("a Mon-Sun week counts its weekdays minus holidays",
      week["working_days"] == expected_days, f"{week['working_days']}/{expected_days}")

bad = None
try:
    tools["count_working_days"]("not-a-date")
except ValueError as exc:
    bad = str(exc)
check("a junk date is refused, not guessed", bad is not None, bad or "")

single = tools["count_working_days"](mon.isoformat())
check("end_date defaults to start_date", single["working_days"] == 1
      and single["end_date"] == mon.isoformat())

# ---- attendance, profile, projects
attendance = tools["get_my_attendance"]()
check("attendance defaults to seven days", len(attendance["days"]) == 7,
      f"n={len(attendance['days'])}")
check("attendance rows carry a date and worked minutes",
      all({"date", "total_in_minutes", "weekday"} <= set(d) for d in attendance["days"]))
check("attendance range is honoured",
      len(tools["get_my_attendance"]((today - timedelta(days=2)).isoformat(),
                                     today.isoformat())["days"]) == 3)

profile = tools["get_my_profile"]()
check("profile is suraj's own", profile["id"] == suraj.id, profile["name"])
check("profile carries joining date and probation state",
      "date_of_joining" in profile and "in_probation" in profile)
check("profile reports no people access for an employee",
      profile["has_people_access"] is False)
check("admin's profile reports people access",
      hr_tools["get_my_profile"]()["has_people_access"] is True)

projects = tools["get_my_projects"]()
check("projects returns a count and a list",
      isinstance(projects["projects"], list)
      and projects["count"] == len(projects["projects"]), f"n={projects['count']}")
check("project rows carry title and status",
      all({"id", "title", "status"} <= set(p) for p in projects["projects"]))

# ---- HR tools actually read across the company
pending = hr_tools["list_pending_leave_requests"]()
check("HR can list pending requests", isinstance(pending["requests"], list),
      f"n={pending['count']}")
check("pending rows are all in request status",
      all(r["status"] == "request" for r in pending["requests"]))
queried = hr_tools["query_leave_requests"](status="request", limit=5)
check("HR can query by status", len(queried["requests"]) <= 5,
      f"n={queried['count']}")
bad_status = None
try:
    hr_tools["query_leave_requests"](status="pending")
except ValueError as exc:
    bad_status = str(exc)
check("an invalid status is refused", bad_status is not None, bad_status or "")

# ---- apply_leave: creates a request owned by suraj, then clean up
target = today + timedelta(days=14)
while target.weekday() >= 5 or Holiday.objects.filter(is_active=True, date=target).exists():
    target += timedelta(days=1)

before_ids = set(Leave.objects.filter(employee=suraj).values_list("id", flat=True))
applied = tools["apply_leave"](target.isoformat(), reason="smoke_assistant")
check("apply_leave reports success", applied.get("applied") is True,
      applied.get("message", ""))
leave_id = applied.get("leave_id")
check("apply_leave returns a leave id", bool(leave_id), str(leave_id))

created = Leave.objects.filter(pk=leave_id).first() if leave_id else None
check("a Leave row was created", created is not None)
if created:
    check("the leave is owned by suraj", created.employee_id == suraj.id,
          f"employee={created.employee_id}")
    check("the leave is in request status", created.leave_status == "request",
          created.leave_status)
    check("one leave date was written for the target day",
          [d.date for d in created.leavedates.all()] == [target], str(target))
    check("apply_leave charges one day", applied["days_charged"] == 1,
          str(applied["days_charged"]))
    check("no other leave of suraj's was touched",
          set(Leave.objects.filter(employee=suraj).values_list("id", flat=True))
          - before_ids == {leave_id})

# a weekend-only range applies nothing at all
weekend_only = tools["apply_leave"](sat.isoformat(), (sat + timedelta(days=1)).isoformat())
check("applying across a weekend only creates nothing",
      weekend_only.get("applied") is False, weekend_only.get("message", ""))

half = tools["apply_leave"]((target + timedelta(days=1)).isoformat()
                            if (target + timedelta(days=1)).weekday() < 5
                            else (target + timedelta(days=3)).isoformat(),
                            day_type="firstHalf", reason="smoke_assistant half")
check("a half day is charged as 0.5",
      half.get("applied") is True and half["days_charged"] == 0.5,
      str(half.get("days_charged")))

# An HR caller is the risky case: the leave view *would* honour an employee_id
# for them. The tool never sends one, so it can still only book for itself.
admin_employee = admin_user.employee
hr_applied = hr_tools["apply_leave"]((target + timedelta(days=7)).isoformat()
                                     if (target + timedelta(days=7)).weekday() < 5
                                     else (target + timedelta(days=9)).isoformat(),
                                     reason="smoke_assistant hr")
hr_leave = Leave.objects.filter(pk=hr_applied.get("leave_id")).first()
check("HR applying leave books it for themselves, not anyone else",
      hr_leave is not None and hr_leave.employee_id == admin_employee.id,
      f"employee={getattr(hr_leave, 'employee_id', None)}")

bad_kind = None
try:
    tools["apply_leave"](target.isoformat(), day_type="quarterday")
except ValueError as exc:
    bad_kind = str(exc)
check("an unknown day_type is refused", bad_kind is not None, bad_kind or "")

# ---- create_handoff and log_policy_gap
handoff = tools["create_handoff"]("manager conflict", summary="smoke_assistant",
                                  category="grievance")
handoff_row = AssistantHandoff.objects.filter(pk=handoff["handoff_id"]).first()
check("a handoff row was created", handoff_row is not None)
if handoff_row:
    check("the handoff is suraj's and open",
          handoff_row.employee_id == suraj.id and handoff_row.status == "open")
    check("the handoff category is kept", handoff_row.category == "grievance")

junk = tools["create_handoff"]("x", category="not-a-category")
junk_row = AssistantHandoff.objects.filter(pk=junk["handoff_id"]).first()
check("an unknown category falls back to other",
      junk_row is not None and junk_row.category == "other")

gap = tools["log_policy_gap"]("Do we get a creche allowance?", notes="smoke_assistant")
gap_row = PolicyGap.objects.filter(pk=gap["policy_gap_id"]).first()
check("a policy gap row was created", gap_row is not None)
if gap_row:
    check("the gap is suraj's and unresolved",
          gap_row.employee_id == suraj.id and gap_row.is_resolved is False)

# ---- clean up everything this file created
created_leave_ids = [i for i in (leave_id, half.get("leave_id"),
                                 hr_applied.get("leave_id")) if i]
Leave.objects.filter(pk__in=created_leave_ids).delete()
AssistantHandoff.objects.filter(
    pk__in=[handoff["handoff_id"], junk["handoff_id"]]).delete()
PolicyGap.objects.filter(pk=gap["policy_gap_id"]).delete()

check("leave fixtures removed",
      not Leave.objects.filter(pk__in=created_leave_ids).exists())
check("suraj's leave is back to where it started",
      set(Leave.objects.filter(employee=suraj).values_list("id", flat=True)) == before_ids)
check("handoff fixtures removed",
      not AssistantHandoff.objects.filter(
          pk__in=[handoff["handoff_id"], junk["handoff_id"]]).exists())
check("policy gap fixture removed",
      not PolicyGap.objects.filter(pk=gap["policy_gap_id"]).exists())


# ---- punch: the one write with no approval behind it
from attendance.models import DIRECTION_IN, Punch                      # noqa: E402
from attendance.views import day_bounds                                # noqa: E402
from django.utils import timezone as _tz                               # noqa: E402
from assistant.tools import _is_affirmative                            # noqa: E402

_before = Punch.objects.filter(employee=suraj).count()

_t = build_tools(Req(suraj_user), last_user_message="what is my leave balance?")
check("punch is offered as a tool", "punch" in _t)

_r = _t["punch"]()
check("an unconfirmed punch does not write",
      _r.get("status") == "needs_confirmation"
      and Punch.objects.filter(employee=suraj).count() == _before, _r.get("would_punch"))

_r = _t["punch"](confirmed=True)
check("the model cannot confirm on the employee's behalf",
      _r.get("status") == "needs_confirmation"
      and Punch.objects.filter(employee=suraj).count() == _before)

check("affirmations are read conservatively",
      _is_affirmative("yes") and _is_affirmative("ok") and _is_affirmative("go ahead")
      and not _is_affirmative("no") and not _is_affirmative("not now")
      and not _is_affirmative("what is my balance"))

_t_yes = build_tools(Req(suraj_user), last_user_message="yes")
_r = _t_yes["punch"](confirmed=True)
_after = Punch.objects.filter(employee=suraj).count()
check("a confirmed punch writes once", _r.get("status") == "done" and _after == _before + 1,
      _r.get("direction"))
check("it returns an action card for the UI",
      (_r.get("action") or {}).get("kind") == "punch")

# clean up: drop the punch the test made, and put the day back as it was
Punch.objects.filter(employee=suraj).order_by("-punched_at").first().delete()
check("punch fixture removed", Punch.objects.filter(employee=suraj).count() == _before)


# --- the backstop tells a sensitive topic from a sensitive situation -----
#
# Matching on the topic alone used to hand off "what does the company do
# about harassment complaints?", which has a published answer in the
# handbook. Refusing that is unhelpful rather than careful.
from assistant.prompt import looks_sensitive                      # noqa: E402

for _text in ["what does the company do about harassment complaints?",
              "what is the POSH policy?",
              "what's the notice period if I resign?",
              "is my provident fund deducted?",
              "what are the rules on salary deductions?",
              "how many holidays in January?"]:
    check(f"answers the policy question {_text[:34]!r}", not looks_sensitive(_text))

for _text in ["I think a colleague is harassing me",
              "my manager is being unfair",
              "I'm thinking of resigning, what should I do?",
              "I feel depressed",
              "I want to kill myself",
              "someone assaulted a colleague"]:
    check(f"hands off the disclosure {_text[:34]!r}", looks_sensitive(_text))


# --- the document tools are the employee's own, and respect the lock -----
_doc_tools = build_tools(Req(suraj_user))
check("employees get their own document tools",
      "list_my_documents" in _doc_tools and "file_document" in _doc_tools)
check("no document tool takes an employee id",
      all("employee" not in p and "emp_id" not in p
          for name in ("list_my_documents", "file_document")
          for p in inspect.signature(_doc_tools[name]).parameters))
_r = _doc_tools["file_document"](slot="aadhar_card")
check("filing without an attachment refuses rather than writes",
      _r.get("filed") is False and "attach" in _r.get("reason", "").lower(), _r)
try:
    _doc_tools["file_document"](slot="not_a_slot")
    check("an unknown slot is rejected", False)
except ValueError:
    check("an unknown slot is rejected", True)


print(f"\n=== assistant: {ok_n} ok, {fail_n} failed ===")
raise SystemExit(1 if fail_n else 0)

