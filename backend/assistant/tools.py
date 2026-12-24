"""The tools AskHR may call, bound to one employee.

`build_tools(request)` resolves the employee **once**, server-side, and returns
callables that close over it. That is the whole security model:

  * No tool takes an employee id. There is no parameter a model — or a user
    talking to a model — can set to read or act for somebody else.
  * Tools go through the code the UI already goes through: `leave.balance`
    for the ledger, the `leave_collection` view for applying leave. One code
    path, so permissions cannot drift between the screen and the assistant.
  * HR-only tools are absent from the returned dict when the viewer lacks
    people access. Not "present but refusing" — absent, so the model never
    sees them.

`build_tools` returns `{name: callable}`. Every callable returns plain
JSON-serialisable data, and its docstring is the tool description the model
layer will publish.
"""

from datetime import date, timedelta
from decimal import Decimal

from django.utils import timezone
from rest_framework.test import APIRequestFactory, force_authenticate

from core.permissions import employee_of, may_see_employees

MAX_RANGE_DAYS = 120
MAX_ROWS = 100
WEEKEND = {5, 6}  # Saturday, Sunday — Attendance Policy §1.1


def _num(value):
    return float(value) if isinstance(value, Decimal) else value


def _parse_day(value, label):
    """Dates arrive from a model as text. Accept ISO, reject anything else."""
    if isinstance(value, date):
        return value
    try:
        return date.fromisoformat(str(value).strip()[:10])
    except (TypeError, ValueError):
        raise ValueError(f"{label} must be a date as YYYY-MM-DD, got {value!r}")


def _holiday_dates(start, end):
    from leave.models import Holiday

    return {h.date for h in Holiday.objects.filter(
        is_active=True, date__gte=start, date__lte=end)}


def _employee_card(employee):
    return {
        "id": employee.id,
        "name": (employee.display_name
                 or f"{employee.first_name} {employee.last_name}".strip()),
        "employee_code": employee.employee_code,
    }


def _leave_card(leave):
    return {
        "id": leave.id,
        "employee": _leave_owner(leave),
        "from_date": leave.leave_date.isoformat() if leave.leave_date else None,
        "to_date": leave.to_date.isoformat() if leave.to_date else None,
        "status": leave.leave_status,
        "type": leave.type,
        "reason": leave.reason,
        "total_days": leave.total_days,
        "days": [{"date": d.date.isoformat(),
                  "kind": d.approved_leave_type or d.requested_leave_type}
                 for d in leave.leavedates.all()],
    }


def _leave_owner(leave):
    owner = leave.employee
    return _employee_card(owner) if owner else None


# Punching is the one write with no approval behind it: a leave request waits
# for HR, but a punch lands in the attendance record immediately. So it takes
# two turns, and the second one is checked against what the employee actually
# said — the model cannot confirm on their behalf.
AFFIRMATIONS = {
    "yes", "y", "yeah", "yep", "yup", "ok", "okay", "sure", "go ahead",
    "do it", "confirm", "confirmed", "please do", "punch me in",
    "punch me out", "punch in", "punch out", "correct", "right", "haan",
}


def _is_affirmative(text):
    cleaned = (text or "").strip().lower().strip(".!? ")
    if not cleaned:
        return False
    if cleaned in AFFIRMATIONS:
        return True
    # "yes please", "ok punch me in" — short replies that open with a yes.
    first = cleaned.split()[0]
    return len(cleaned.split()) <= 5 and first in {
        "yes", "yeah", "yep", "yup", "ok", "okay", "sure", "confirm", "haan"}


def _span_label(dates):
    """"28-29 Dec" for a range, "28 Dec" for one day."""
    from datetime import date as _date

    if not dates:
        return ""
    first, last = _date.fromisoformat(dates[0]), _date.fromisoformat(dates[-1])
    if first == last:
        return first.strftime("%-d %b")
    if (first.month, first.year) == (last.month, last.year):
        return f"{first.day}-{last.strftime('%-d %b')}"
    return f"{first.strftime('%-d %b')} - {last.strftime('%-d %b')}"


def build_tools(request, last_user_message="", attachment_id=None):
    """Resolve the caller once and hand back the tools bound to them.

    Returns `{}` when the request has no employee behind it — an unbound
    toolset is never produced, so there is no path on which a tool runs
    without an owner.
    """
    employee = employee_of(request)
    if employee is None:
        return {}

    user = request.user
    is_hr = may_see_employees(request)
    factory = APIRequestFactory()

    def _staged():
        """The attachment for this turn, if it belongs to this employee."""
        if not attachment_id:
            return None
        from .models import ChatAttachment

        return ChatAttachment.objects.filter(
            pk=attachment_id, employee=employee, filed_at__isnull=True).first()

    # ----------------------------------------------------------------- reads

    def get_leave_balance(financial_year=None):
        """The employee's own paid-leave ledger for a financial year.

        The ledger is derived, never stored by hand, so this recomputes it.
        The financial year runs April to March and is named by the April it
        opened: `financial_year=2026` means Apr 2026 - Mar 2027. Defaults to
        the financial year containing today.

        Returns the twelve monthly rows and the current closing balance in
        days, where a half day is 0.5.
        """
        from leave.balance import financial_year_of, recompute

        year = int(financial_year) if financial_year else financial_year_of(date.today())
        rows = recompute(employee, year)
        today = date.today()
        current = next((r for r in rows
                        if (r.year, r.month) == (today.year, today.month)), rows[-1])
        return {
            "financial_year": year,
            "financial_year_label": f"April {year} - March {year + 1}",
            "current_balance_days": _num(current.leave_balance),
            "as_of_month": f"{current.year}-{current.month:02d}",
            "accrual_per_month_days": _num(rows[0].paid_leave) or 1.5,
            "months": [{
                "year": r.year,
                "month": r.month,
                "opening_balance": _num(r.prev_leave_balance),
                "accrued": _num(r.paid_leave),
                "leave_taken": _num(r.leave_taken),
                "extra_days": _num(r.extra_days),
                "closing_balance": _num(r.leave_balance),
            } for r in rows],
        }

    def get_holidays(year=None, month=None):
        """Declared company holidays, optionally narrowed to a year or month.

        Defaults to the current calendar year. These are paid non-working days
        that need no leave request. Duplicated calendar entries are collapsed.
        """
        from leave.models import Holiday

        year = int(year) if year else date.today().year
        queryset = Holiday.objects.filter(is_active=True, date__year=year)
        if month:
            queryset = queryset.filter(date__month=int(month))

        seen = {}
        for holiday in queryset.order_by("date"):
            seen.setdefault((holiday.date, holiday.name.strip()), holiday)
        rows = [{"date": day.isoformat(), "name": name,
                 "weekday": day.strftime("%A")}
                for (day, name) in sorted(seen)]
        return {"year": year, "month": int(month) if month else None,
                "count": len(rows), "holidays": rows}

    def count_working_days(start_date, end_date=None):
        """Working days between two dates, inclusive, for leave arithmetic.

        Saturdays, Sundays and declared holidays are excluded. `end_date`
        defaults to `start_date`. Dates are YYYY-MM-DD. Use this before
        quoting how many days a leave request will cost.
        """
        start = _parse_day(start_date, "start_date")
        end = _parse_day(end_date, "end_date") if end_date else start
        if end < start:
            raise ValueError("end_date is before start_date")
        if (end - start).days > MAX_RANGE_DAYS:
            raise ValueError(f"range is longer than {MAX_RANGE_DAYS} days")

        holidays = _holiday_dates(start, end)
        working, skipped = [], []
        day = start
        while day <= end:
            if day.weekday() in WEEKEND:
                skipped.append({"date": day.isoformat(), "why": "weekly off"})
            elif day in holidays:
                skipped.append({"date": day.isoformat(), "why": "company holiday"})
            else:
                working.append(day.isoformat())
            day += timedelta(days=1)
        return {
            "start_date": start.isoformat(),
            "end_date": end.isoformat(),
            "working_days": len(working),
            "working_dates": working,
            "excluded": skipped,
        }

    def get_my_attendance(start_date=None, end_date=None):
        """The employee's own punches and worked time, day by day.

        Defaults to the last seven days ending today. In-office minutes
        already exclude the fixed 13:30-14:30 lunch window. A day with no
        punches comes back with null worked minutes, not zero.
        """
        from attendance.views import day_summary

        end = _parse_day(end_date, "end_date") if end_date else date.today()
        start = _parse_day(start_date, "start_date") if start_date else end - timedelta(days=6)
        if end < start:
            raise ValueError("end_date is before start_date")
        if (end - start).days > 62:
            raise ValueError("attendance can be read 62 days at a time")

        days, total = [], 0
        day = start
        while day <= end:
            summary = day_summary(employee, day)
            minutes = summary.get("total_in_minutes")
            total += minutes or 0
            days.append({
                "date": day.isoformat(),
                "weekday": day.strftime("%A"),
                "total_in_minutes": minutes,
                "first_in": summary.get("first_entry"),
                "last_out": summary.get("last_event"),
                "punch_count": summary.get("punch_count"),
                "is_missing_punch": summary.get("is_missing_punch"),
            })
            day += timedelta(days=1)
        return {"start_date": start.isoformat(), "end_date": end.isoformat(),
                "total_minutes": total, "days": days}

    def get_my_profile():
        """The employee's own profile: name, code, department, role, joining
        date, employment type, probation and notice dates.

        Use it to answer questions that depend on who the employee is — how
        long they have been here, whether they are still on probation, which
        department they sit in.
        """
        role = employee.role
        return {
            **_employee_card(employee),
            "email": employee.email,
            "department": getattr(employee.department, "name", None),
            "company": getattr(employee.company, "name", None),
            "role": getattr(role, "name", None),
            "employment_type": employee.employment_type,
            "date_of_joining": (employee.date_of_joining.isoformat()
                                if employee.date_of_joining else None),
            "in_probation": employee.in_probation,
            "probation_end_date": (employee.probation_end_date.isoformat()
                                   if employee.probation_end_date else None),
            "notice_period_end_date": (employee.notice_period_end_date.isoformat()
                                       if employee.notice_period_end_date else None),
            "is_sandwich_exempt": employee.is_sandwich_blacklisted,
            "has_people_access": is_hr,
        }

    def get_my_projects():
        """The projects the employee is currently a member of, with the role
        they play on each and the project's status."""
        from projects.models import ProjectEmployee

        rows = ProjectEmployee.objects.filter(
            employee=employee, is_active=True, project__is_active=True
        ).select_related("project").order_by("project__title")
        return {"count": rows.count(), "projects": [{
            "id": row.project_id,
            "title": row.project.title,
            "status": row.project.status,
            "role": row.role,
            "is_archived": row.project.is_archive,
        } for row in rows]}

    def get_my_tasks(include_completed=None):
        """The tasks assigned to the employee on their projects.

        Each one carries its project, the board column it sits in, its
        priority, due date, whether it is done and whether they are marked as
        working on it right now. Completed tasks are left out unless
        `include_completed` is true. Use this for anything about what they
        are working on, what is due today or this week, and what is overdue.
        """
        from projects.models import Task

        rows = (Task.objects
                .filter(assignments__employee=employee, is_deleted=False,
                        is_archive=False, project__is_active=True)
                .select_related("project", "board", "priority")
                .order_by("due_date", "position", "id"))
        if not include_completed:
            rows = rows.filter(is_completed=False)

        working = set(Task.objects
                      .filter(assignments__employee=employee,
                              assignments__is_working=True)
                      .values_list("id", flat=True))
        tasks = [{
            "id": task.id,
            "title": task.title,
            "project": task.project.title,
            "board": task.board.name,
            "priority": task.priority.name if task.priority else None,
            "due_date": task.due_date.isoformat() if task.due_date else None,
            "estimate_hours": round(task.task_time / 60, 2) if task.task_time else None,
            "is_completed": task.is_completed,
            "is_working_on_it": task.id in working,
        } for task in rows]
        return {"count": len(tasks), "today": timezone.localdate().isoformat(),
                "tasks": tasks}

    # ---------------------------------------------------------------- writes

    def apply_leave(start_date, end_date=None, reason="", day_type="fullday",
                    description=""):
        """Apply for leave for the employee, for themselves only.

        `day_type` is `fullday`, `firstHalf` or `secondHalf` and applies to
        every day in the range; a half day counts as 0.5. Weekends and
        declared holidays inside the range are not charged and are not
        submitted. The request is created with status `request` — HR approving
        it is the confirmation, and the balance is only debited then.

        Check `count_working_days` first and tell the employee the cost before
        calling this.
        """
        from leave.models import HALF_DAY_VALUES, TYPE_FULLDAY
        from leave.views import leave_collection

        kind = str(day_type or TYPE_FULLDAY)
        if kind != TYPE_FULLDAY and kind not in HALF_DAY_VALUES:
            raise ValueError("day_type must be fullday, firstHalf or secondHalf")

        span = count_working_days(start_date, end_date)
        if not span["working_dates"]:
            return {"applied": False,
                    "message": "Every day in that range is a weekly off or a "
                               "company holiday, so there is no leave to apply for.",
                    "excluded": span["excluded"]}

        payload = {
            "leave_date": span["working_dates"][0],
            "to_date": span["working_dates"][-1],
            "reason": reason or "",
            "description": description or "",
            "leave_dates": [{"date": day, "leaveValue": kind}
                            for day in span["working_dates"]],
        }
        # Deliberately no employee_id: the view falls back to the authenticated
        # viewer, and clamps to them anyway for a non-HR caller.
        inner = factory.post("/api/leave", payload, format="json")
        force_authenticate(inner, user=user)
        response = leave_collection(inner)
        body = response.data or {}

        if response.status_code >= 400 or not body.get("status", True):
            return {"applied": False,
                    "message": body.get("message") or "Leave could not be applied."}

        leave = body.get("leave") or {}
        return {
            "applied": True,
            "leave_id": leave.get("id"),
            "status": leave.get("leave_status"),
            "from_date": span["working_dates"][0],
            "to_date": span["working_dates"][-1],
            "days_charged": len(span["working_dates"]) * (
                0.5 if kind in HALF_DAY_VALUES else 1),
            "excluded": span["excluded"],
            "message": "Leave requested. It is pending HR approval.",
            "action": {
                "kind": "leave",
                "label": "Leave requested",
                "detail": _span_label(span["working_dates"]),
                "status": "Awaiting HR",
                "href": "/leave",
                "cta": "Check it in My Leaves",
            },
        }

    def create_handoff(reason, summary="", category="other"):
        """Route this conversation to a human in HR and stop answering.

        Call it for anything personal, contested or about pay: harassment or
        POSH, a grievance or conflict with a colleague or manager, a pay
        dispute, a performance rating or disciplinary matter, or resignation.
        `category` is one of harassment, grievance, pay, performance,
        resignation, other. Tell the employee it has gone to a person.
        """
        from .models import AssistantHandoff

        allowed = {key for key, _ in AssistantHandoff.CATEGORY_CHOICES}
        handoff = AssistantHandoff.objects.create(
            employee=employee,
            category=category if category in allowed else "other",
            reason=str(reason or "")[:255],
            summary=summary or "",
        )
        return {"handoff_id": handoff.id, "category": handoff.category,
                "status": handoff.status,
                "message": "Passed to the HR team. Someone will get back to you."}

    def log_policy_gap(question, notes=""):
        """Record a question the handbook does not answer.

        Call it whenever you have to say you do not know, instead of guessing.
        Pass the employee's question as they asked it.
        """
        from .models import PolicyGap

        gap = PolicyGap.objects.create(
            employee=employee, question=str(question or ""), notes=notes or "")
        return {"policy_gap_id": gap.id, "logged": True}

    def punch(confirmed=None):
        """Punch the employee in or out. The direction follows their last
        punch today, so it is always the opposite of where they are now.

        This writes to the attendance record straight away and nobody
        approves it afterwards, so it takes two steps: call it with
        `confirmed` absent or false to find out what would happen and ask the
        employee to confirm in their own words, then call it again with
        `confirmed` true only after they have said yes.
        """
        from attendance.models import DIRECTION_IN, Punch
        from attendance.views import day_bounds, punch_in_or_out

        start, end = day_bounds(timezone.localdate())
        last = (Punch.objects.filter(employee=employee, punched_at__gte=start,
                                     punched_at__lt=end)
                .order_by("-punched_at").first())
        would_be = "out" if (last and last.direction == DIRECTION_IN) else "in"

        if not confirmed:
            return {"status": "needs_confirmation", "would_punch": would_be,
                    "currently": "in" if would_be == "out" else "out",
                    "ask": f"Punch you {would_be} now?"}

        # The backstop: `confirmed` is only honoured when the employee's own
        # last message reads as a yes. A model that decides to confirm on
        # their behalf gets sent back round.
        if not _is_affirmative(last_user_message):
            return {"status": "needs_confirmation", "would_punch": would_be,
                    "ask": f"Punch you {would_be} now?",
                    "note": "The employee has not confirmed yet in their own words."}

        http = factory.post("/api/punch-in-or-out", {"device_type": "askhr"},
                            format="json")
        force_authenticate(http, user=user)
        response = punch_in_or_out(http)
        if response.status_code != 200 or not response.data.get("status"):
            return {"error": (response.data.get("error") or {}).get(
                "message", "Could not punch.")}

        direction = response.data.get("direction")
        return {
            "status": "done", "direction": direction,
            "at": timezone.localtime().strftime("%H:%M"),
            "action": {"kind": "punch", "direction": direction,
                       "label": f"Punched {direction}",
                       "detail": timezone.localtime().strftime("%H:%M"),
                       "status": "Recorded",
                       "href": "/attendance",
                       "cta": "See today's attendance"},
        }

    tools = {
        "get_leave_balance": get_leave_balance,
        "punch": punch,
        "get_holidays": get_holidays,
        "count_working_days": count_working_days,
        "get_my_attendance": get_my_attendance,
        "get_my_profile": get_my_profile,
        "get_my_projects": get_my_projects,
        "get_my_tasks": get_my_tasks,
        "apply_leave": apply_leave,
        "create_handoff": create_handoff,
        "log_policy_gap": log_policy_gap,
    }


    # ------------------------------------------------------- own documents

    def list_my_documents():
        """Which of the employee's identity documents are already on file.

        Returns every slot the Documents screen offers, each marked filed or
        empty. Check this before filing anything: a slot that is already
        filled is frozen to the employee and only HR can replace it.
        """
        from employee_profile.views import DOCUMENT_SLOTS
        from employee_profile.models import Document

        on_file = dict(Document.objects
                       .filter(employee=employee, is_deleted=False,
                               document_type__in=DOCUMENT_SLOTS)
                       .values_list("document_type", "original_name"))
        return {
            "slots": [{"slot": slot,
                       "label": slot.replace("_", " "),
                       "filed": slot in on_file,
                       "filename": on_file.get(slot, "")}
                      for slot in DOCUMENT_SLOTS],
            "attachment_waiting": _staged() is not None,
            "attachment_name": getattr(_staged(), "original_name", ""),
        }

    def file_document(slot):
        """File the attached document into one of the employee's slots.

        `slot` is one of aadhar_card, pan_card, driving_licence_card,
        esic_number, passport_photo, cheque_photo or
        latest_graduation_certificate. Only works when the employee has
        actually attached a file to the chat.

        Refuses if that slot already holds a document: identity documents are
        write-once for the employee, and replacing one is an HR action. Call
        `list_my_documents` first and tell the employee what is already there
        rather than discovering it here.
        """
        from employee_profile.models import Document
        from employee_profile.views import DOCUMENT_SLOTS, _document_guard

        if slot not in DOCUMENT_SLOTS:
            raise ValueError(f"slot must be one of {list(DOCUMENT_SLOTS)}")

        staged = _staged()
        if staged is None:
            return {"filed": False,
                    "reason": "There is no file attached to this conversation. "
                              "Ask the employee to attach one."}

        # The same rule the REST API enforces, called rather than restated,
        # so the assistant can never be the lenient way in.
        denied = _document_guard(request, employee.id, slot)
        if denied is not None:
            return {"filed": False, "slot": slot,
                    "reason": denied.data.get("message", "Not allowed."),
                    "needs_hr": True}

        document = Document.objects.create(
            employee=employee, document_type=slot, file=staged.file,
            original_name=staged.original_name)
        staged.filed_as = slot
        staged.filed_at = timezone.now()
        staged.save(update_fields=["filed_as", "filed_at", "updatedAt"])
        return {
            "filed": True, "slot": slot, "document_id": document.id,
            "filename": document.original_name,
            "action": {
                "kind": "document",
                "label": f"{slot.replace('_', ' ').title()} filed",
                "detail": document.original_name,
                "status": "On file",
                "href": "/document",
                "cta": "Open Documents",
            },
        }

    tools["list_my_documents"] = list_my_documents
    tools["file_document"] = file_document

    # ----------------------------------------------------------- timesheet

    def log_timesheet_entry(task, hours, date=None, description=None,
                            work_type=None):
        """Write a line on the employee's timesheet for a day.

        `task` is what they worked on, `hours` how long (2, or 1.5). `date`
        is YYYY-MM-DD and defaults to today. The month's sheet is opened
        automatically, so there is no setup step to mention.

        This goes through the same endpoint the Timesheet screen uses, so a
        month that is already submitted refuses the write here too. If it
        does, say so and offer to ask HR to reopen it — do not try again.
        """
        from timesheet.views import timesheet_entry_collection

        payload = {"task_title": str(task or "").strip(), "hours": hours}
        if date:
            payload["date"] = _parse_day(date, "date").isoformat()
        if description:
            payload["description"] = str(description)
        if work_type:
            payload["work_type"] = str(work_type)

        http = factory.post("/api/timesheet-entry", payload, format="json")
        force_authenticate(http, user=user)
        response = timesheet_entry_collection(http)
        if response.status_code != 200 or not response.data.get("status"):
            return {"error": (response.data.get("error") or {}).get(
                "message", "Could not log that.")}

        entry = response.data.get("entry") or {}
        return {
            "status": "done",
            "entry": entry,
            "day_hours": response.data.get("day_hours"),
            "action": {"kind": "timesheet", "label": "Timesheet updated",
                       "detail": f"{entry.get('hours')}h — {entry.get('task_title')}",
                       "status": "Logged",
                       "href": "/timesheet",
                       "cta": "Open your timesheet"},
        }

    def get_my_timesheet(month=None, year=None):
        """What the employee has logged in a month, day by day.

        `month` 1-12 and `year` default to the current month. Returns the
        status of the sheet, the total hours, and each day's lines.
        """
        from timesheet.models import Timesheet

        today = timezone.localdate()
        wanted_month = int(month) if month else today.month
        wanted_year = int(year) if year else today.year
        if not 1 <= wanted_month <= 12:
            raise ValueError("month must be between 1 and 12")

        sheet = Timesheet.objects.filter(employee=employee, year=wanted_year,
                                         month=wanted_month,
                                         is_deleted=False).first()
        if sheet is None:
            return {"exists": False, "month": wanted_month, "year": wanted_year,
                    "total_hours": 0, "days": [],
                    "note": "Nothing logged for that month yet."}

        days = {}
        for entry in sheet.entries.all():
            days.setdefault(entry.date.isoformat(), []).append(
                {"task": entry.task_title, "hours": _num(entry.hours),
                 "work_type": entry.work_type})
        return {
            "exists": True, "timesheet_id": sheet.id,
            "period": sheet.period_label, "status": sheet.status,
            "editable": sheet.is_editable,
            "total_hours": round(sum(_num(e.hours) for e in sheet.entries.all()), 2),
            "days": [{"date": day, "entries": rows}
                     for day, rows in sorted(days.items())],
        }

    def list_my_salary_slips(year=None):
        """The employee's own salary slips, newest month first.

        Read-only, and only ever their own. Returns the month, whether they
        have acknowledged it, and the link to open it — never the file
        itself, and never anybody else's.
        """
        from payroll.models import SalarySlip

        rows = SalarySlip.objects.filter(employee=employee, is_deleted=False)
        if year:
            rows = rows.filter(year=int(year))
        return {
            "count": rows.count(),
            "slips": [{"id": slip.id, "period": slip.period_label,
                       "net_pay": _num(slip.net_pay),
                       "acknowledged": slip.acknowledged_at is not None,
                       "open_at": "/salary-slips"}
                      for slip in rows[:MAX_ROWS]],
        }

    tools["log_timesheet_entry"] = log_timesheet_entry
    tools["get_my_timesheet"] = get_my_timesheet
    tools["list_my_salary_slips"] = list_my_salary_slips

    if not is_hr:
        return tools

    # ------------------------------------------------- HR-only, read-only
    # Gated here rather than in the prompt: a viewer without people access
    # never gets these callables at all, so no amount of persuasion reaches
    # another employee's leave.

    def _leaves():
        from leave.views import leaves

        return leaves()

    def list_pending_leave_requests(limit=20):
        """Leave requests awaiting a decision, across the company.

        HR only. Oldest request date first, so the longest-waiting is on top.
        """
        from leave.models import STATUS_REQUEST

        rows = _leaves().filter(leave_status=STATUS_REQUEST).order_by("leave_date")
        total = rows.count()
        capped = min(int(limit or 20), MAX_ROWS)
        return {"count": total, "returned": min(total, capped),
                "requests": [_leave_card(leave) for leave in rows[:capped]]}

    def query_leave_requests(status=None, from_date=None, to_date=None,
                             employee_name=None, limit=20):
        """Search leave requests across the company.

        HR only. `status` is `request`, `approved` or `reject`. `from_date`
        and `to_date` bound the leave date. `employee_name` matches part of a
        first or last name. Most recent leave date first.
        """
        from leave.models import STATUS_CHOICES

        rows = _leaves()
        if status:
            valid = {key for key, _ in STATUS_CHOICES}
            if status not in valid:
                raise ValueError(f"status must be one of {sorted(valid)}")
            rows = rows.filter(leave_status=status)
        if from_date:
            rows = rows.filter(leave_date__gte=_parse_day(from_date, "from_date"))
        if to_date:
            rows = rows.filter(leave_date__lte=_parse_day(to_date, "to_date"))
        if employee_name:
            from django.db.models import Q

            name = str(employee_name).strip()
            rows = rows.filter(Q(employee__first_name__icontains=name)
                               | Q(employee__last_name__icontains=name)
                               | Q(employee__display_name__icontains=name))

        total = rows.count()
        capped = min(int(limit or 20), MAX_ROWS)
        rows = rows.order_by("-leave_date")[:capped]
        return {"count": total, "returned": len(rows),
                "requests": [_leave_card(leave) for leave in rows]}


    tools["list_pending_leave_requests"] = list_pending_leave_requests
    tools["query_leave_requests"] = query_leave_requests
    return tools
