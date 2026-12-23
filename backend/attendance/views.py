"""Punches, attendance summaries, punch analysis and missed-punch alerts.

Daily figures are derived from punch rows at read time rather than stored, so
correcting a punch fixes every report that touches that day.
"""

from datetime import datetime, time, timedelta

from django.db.models import Q
from django.utils import timezone
from rest_framework import serializers
from rest_framework.decorators import api_view

from accounts.models import Employee
from core.envelope import fail, ok
from core.permissions import may_see_employees

from .models import (
    DIRECTION_IN,
    DIRECTION_OUT,
    IpSetting,
    MissedPunchAlert,
    Punch,
    WorkingSession,
)


class PunchSerializer(serializers.ModelSerializer):
    employee_id = serializers.IntegerField()

    class Meta:
        model = Punch
        exclude = ["employee"]


class IpSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = IpSetting
        fields = "__all__"


def me(request):
    return getattr(request.user, "employee", None)


def parse_day(value, default=None):
    if not value:
        return default
    text = str(value)[:10]
    try:
        return datetime.strptime(text, "%Y-%m-%d").date()
    except ValueError:
        return default


def day_bounds(day):
    """A local calendar day as an aware datetime range."""
    start = timezone.make_aware(datetime.combine(day, time.min))
    return start, start + timedelta(days=1)


def last_punch_today(employee_id):
    start, end = day_bounds(timezone.localdate())
    return Punch.objects.filter(employee_id=employee_id, punched_at__gte=start,
                                punched_at__lt=end).order_by("-punched_at").first()


def pair_punches(punches):
    """Fold a day's punches into in/out pairs.

    Devices drop swipes, so this tolerates an unmatched entry or exit instead
    of failing: a trailing "in" produces a pair with no exit, which is exactly
    what a missed punch looks like.
    """
    pairs, open_in = [], None
    for punch in punches:
        if punch.direction == DIRECTION_IN:
            if open_in is not None:
                pairs.append((open_in, None))
            open_in = punch
        else:
            pairs.append((open_in, punch))
            open_in = None
    if open_in is not None:
        pairs.append((open_in, None))
    return pairs


def overlap_minutes(start_a, end_a, start_b, end_b):
    """Minutes the interval [start_a, end_a) shares with [start_b, end_b)."""
    first = max(start_a, start_b)
    last = min(end_a, end_b)
    if last <= first:
        return 0
    return int((last - first).total_seconds() // 60)


def lunch_window(day):
    """The fixed break the attendance chart excludes.

    `BarChar.js` states the rule outright: in-office time "already excludes
    the 1:30-2:30 PM lunch window". It is a fixed window, not a deduction of
    the longest gap, so a short errand at noon still counts as time out.
    """
    from datetime import time as time_cls

    return (
        timezone.make_aware(datetime.combine(day, time_cls(13, 30))),
        timezone.make_aware(datetime.combine(day, time_cls(14, 30))),
    )



def _numeric_code(employee):
    """A code the grid can `parseInt`. Never blank, never alphabetic."""
    for candidate in (employee.easy_time_id, employee.employee_code):
        raw = str(candidate or "").strip()
        if raw.isdigit():
            return raw
    return str(employee.id)


def day_summary(employee, day):
    """One day of attendance, shaped for the chart and the reports.

    `total_in_minutes` is null rather than 0 when nothing was recorded: the
    chart greys a null day out, while a 0 would draw it as a day worked badly.
    """
    start, end = day_bounds(day)
    punches = list(Punch.objects.filter(employee=employee, punched_at__gte=start,
                                        punched_at__lt=end).order_by("punched_at"))
    pairs = pair_punches(punches)
    lunch_start, lunch_end = lunch_window(day)

    worked = lunch_in_office = 0
    missed = 0
    sessions = []
    for entry, exit_punch in pairs:
        if entry is None or exit_punch is None:
            missed += 1
        if entry and exit_punch:
            minutes = int((exit_punch.punched_at - entry.punched_at).total_seconds() // 60)
            overlap = overlap_minutes(entry.punched_at, exit_punch.punched_at,
                                      lunch_start, lunch_end)
            worked += minutes
            lunch_in_office += overlap
            sessions.append({
                "entry": entry.punched_at.strftime("%H:%M"),
                "exit": exit_punch.punched_at.strftime("%H:%M"),
                "duration_minutes": minutes,
                "lunch_minutes": overlap,
                "is_open": False,
                "miss_punch": False,
            })
        elif entry:
            sessions.append({
                "entry": entry.punched_at.strftime("%H:%M"), "exit": None,
                "duration_minutes": 0, "lunch_minutes": 0,
                "is_open": True, "miss_punch": True,
            })
        else:
            sessions.append({
                "entry": None, "exit": exit_punch.punched_at.strftime("%H:%M"),
                "duration_minutes": 0, "lunch_minutes": 0,
                "is_open": False, "miss_punch": True,
            })

    gaps = []
    lunch_in_gaps = 0
    previous_exit = None
    for entry, exit_punch in pairs:
        if previous_exit and entry:
            minutes = int((entry.punched_at - previous_exit.punched_at).total_seconds() // 60)
            overlap = overlap_minutes(previous_exit.punched_at, entry.punched_at,
                                      lunch_start, lunch_end)
            lunch_in_gaps += overlap
            gaps.append({
                "in_at": entry.punched_at.strftime("%H:%M"),
                "out_at": previous_exit.punched_at.strftime("%H:%M"),
                "duration_minutes": minutes,
                "gap_minutes": minutes,
                "lunch_minutes": overlap,
                "out_of_office_minutes": max(minutes - overlap, 0),
                "is_lunch_break": overlap > 0,
                "miss_punch": False,
                "device_type": entry.device_type,
            })
        if exit_punch:
            previous_exit = exit_punch

    gap_minutes = sum(g["duration_minutes"] for g in gaps)
    gap_excl_lunch = max(gap_minutes - lunch_in_gaps, 0)

    first_entry = next((e for e, _ in pairs if e), None)
    last_exit = next((x for _, x in reversed(pairs) if x), None)
    has_data = bool(punches)
    # Lunch taken at the desk still comes off the in-office figure.
    total_in = max(worked - lunch_in_office, 0) if has_data else None

    return {
        "date": day.isoformat(),
        # The General Attendance grid keys its rows on `emp_code`, and the
        # client runs it through `parseInt` first — so a blank or non-numeric
        # code becomes NaN, every row collides, and the screen goes blank.
        # Fall back to the employee id, which is always numeric.
        "emp_code": _numeric_code(employee),
        "full_name": employee.display_name or employee.full_name,
        "dept_name": employee.department.name if employee.department else "",
        "entry": first_entry.punched_at.isoformat() if first_entry else None,
        "exit": last_exit.punched_at.isoformat() if last_exit else None,
        # The chart prints these straight into its tooltip, so they are
        # wall-clock strings rather than timestamps.
        "first_entry": first_entry.punched_at.strftime("%H:%M") if first_entry else None,
        "last_event": last_exit.punched_at.strftime("%H:%M") if last_exit else None,
        "total_in_minutes": total_in,
        "lunch_minutes": lunch_in_office + lunch_in_gaps,
        "gap_minutes": gap_minutes,
        "total_gap_minutes": gap_minutes,
        "gap_excl_lunch_minutes": gap_excl_lunch,
        "out_of_office_minutes": gap_excl_lunch,
        "miss_punch_count": missed,
        # The Punch Analysis popup maps both lists without a guard.
        "miss_punches": [
            {"time": (entry or exit_punch).punched_at.strftime("%H:%M"),
             "type": "missing_out" if entry else "missing_in",
             "terminal_alias": ((entry or exit_punch).device_type or "").capitalize()}
            for entry, exit_punch in pairs if entry is None or exit_punch is None
        ],
        "timeline": [
            {"time": p.punched_at.strftime("%H:%M"),
             "device_type": p.direction,
             "terminal_alias": (p.device_type or "").capitalize(),
             "in_lunch": lunch_start <= p.punched_at < lunch_end}
            for p in punches
        ],
        "sessions": sessions,
        "session_count": len(sessions),
        "gaps": gaps,
        "is_in_office": bool(pairs) and pairs[-1][1] is None,
        # Kept for the reports and the absentee list, which predate the chart.
        "totalminutes": worked,
        "duration_minutes": worked,
        "punch_count": len(punches),
        "is_missing_punch": missed > 0,
    }


# --------------------------------------------------------------------------
# punching
# --------------------------------------------------------------------------

@api_view(["POST"])
def punch_in_or_out(request):
    """Toggle: the direction follows whatever the last punch today was."""
    employee = me(request)
    if employee is None:
        return fail("Only an employee can punch.", 403)

    now = timezone.now()
    start, end = day_bounds(timezone.localdate())
    last = Punch.objects.filter(employee=employee, punched_at__gte=start,
                                punched_at__lt=end).order_by("-punched_at").first()
    direction = DIRECTION_OUT if (last and last.direction == DIRECTION_IN) else DIRECTION_IN

    punch = Punch.objects.create(
        employee=employee, punched_at=now, direction=direction,
        device_type=request.data.get("device_type") or "web",
        emp_code=employee.easy_time_id or employee.employee_code,
    )

    if direction == DIRECTION_OUT:
        _close_sessions(employee, now)

    return ok({"punch": PunchSerializer(punch).data, "direction": direction,
               "punch_in_time": now.isoformat() if direction == DIRECTION_IN else None},
              message=f"Punched {direction} successfully.")


def _close_sessions(employee, when):
    """Close open working sessions and bank the minutes as time logs."""
    from projects.models import TimeLog

    for session in WorkingSession.objects.filter(employee=employee, ended_at__isnull=True):
        session.ended_at = when
        session.save(update_fields=["ended_at", "updatedAt"])
        if session.project_id and session.minutes > 0:
            TimeLog.objects.create(
                employee=employee, project_id=session.project_id, task_id=session.task_id,
                date=timezone.localdate(), minutes=session.minutes,
                note=session.note or "Auto-logged on punch out")


@api_view(["POST"])
def punch_out_all_employee(request):
    from core.permissions import may_see_employees

    if not may_see_employees(request):
        return fail("You do not have permission to punch everyone out.", 403)
    """Close the day for anyone still punched in.

    Run at end of day so a forgotten punch-out does not carry into tomorrow's
    figures.
    """
    now = timezone.now()
    start, end = day_bounds(timezone.localdate())
    closed = []

    for employee in Employee.objects.filter(is_deleted=False, is_active=True):
        last = Punch.objects.filter(employee=employee, punched_at__gte=start,
                                    punched_at__lt=end).order_by("-punched_at").first()
        if last and last.direction == DIRECTION_IN:
            Punch.objects.create(employee=employee, punched_at=now, direction=DIRECTION_OUT,
                                 device_type="system", is_manual=True,
                                 note="Auto punch-out", emp_code=last.emp_code)
            _close_sessions(employee, now)
            closed.append(employee.id)

    return ok({"count": len(closed), "employee_ids": closed},
              message=f"Punched out {len(closed)} employees.")


@api_view(["POST"])
def employee_forgot_punch(request):
    """Add a punch the employee missed, at the hour and minute they give."""
    employee = me(request)
    if employee is None:
        return fail("Only an employee can record a missed punch.", 403)

    day = parse_day(request.data.get("date"), timezone.localdate())
    try:
        hour = int(request.data.get("hour", 0))
        minute = int(request.data.get("min", request.data.get("minute", 0)))
    except (TypeError, ValueError):
        return fail("A valid time is required.")
    if not (0 <= hour < 24 and 0 <= minute < 60):
        return fail("A valid time is required.")

    when = timezone.make_aware(datetime.combine(day, time(hour, minute)))
    direction = request.data.get("direction")
    if direction not in (DIRECTION_IN, DIRECTION_OUT):
        # Infer it: a punch before the day's last entry is an exit.
        start, end = day_bounds(day)
        count = Punch.objects.filter(employee=employee, punched_at__gte=start,
                                     punched_at__lt=end).count()
        direction = DIRECTION_OUT if count % 2 else DIRECTION_IN

    punch = Punch.objects.create(employee=employee, punched_at=when, direction=direction,
                                 device_type="manual", is_manual=True,
                                 note=request.data.get("reason") or "Forgot to punch",
                                 emp_code=employee.easy_time_id or employee.employee_code)
    MissedPunchAlert.objects.filter(employee=employee, date=day).update(
        status=MissedPunchAlert.STATUS_RESOLVED, resolved_at=timezone.now())
    return ok({"punch": PunchSerializer(punch).data}, message="Punch recorded successfully.")


@api_view(["POST"])
def send_forgot_punch_mail(request):
    """Notify the employee that a punch is missing."""
    from workspace.models import Notification

    employee_id = request.data.get("employee_id")
    if not employee_id:
        return fail("An employee is required.")
    Notification.objects.create(
        employee_id=employee_id, title="Missed punch",
        body=request.data.get("message") or "You have a missing punch to correct.",
        link="/missed-punch-history")
    return ok(message="Reminder sent.")


# --------------------------------------------------------------------------
# reports
# --------------------------------------------------------------------------

@api_view(["POST"])
def employee_punch_detail(request):
    """`onSuccess: (data) => data.days` — one summary per day in the range."""
    emp_code = request.data.get("emp_code")
    start = parse_day(request.data.get("start_date"),
                      timezone.localdate() - timedelta(days=30))
    end = parse_day(request.data.get("end_date"), timezone.localdate())

    employee = None
    if emp_code:
        employee = Employee.objects.filter(
            Q(easy_time_id=str(emp_code)) | Q(employee_code=str(emp_code))).first()
        # `emp_code` names somebody; without people access the only record
        # you may read through it is your own.
        if (employee is not None and employee != me(request)
                and not may_see_employees(request)):
            return fail("You may only view your own attendance.", 403)
    if employee is None:
        employee = me(request)
    if employee is None:
        return fail("Employee not found.", 404)

    days, cursor = [], start
    while cursor <= end:
        days.append(day_summary(employee, cursor))
        cursor += timedelta(days=1)

    total = sum(d["totalminutes"] for d in days)
    return ok({"days": days, "rows": days, "count": len(days), "totalminutes": total})


@api_view(["POST"])
def employee_attendance_data(request):
    """One employee's totals over a range."""
    raw = str(request.data.get("employee_id") or "").strip()
    # A non-numeric id would raise on the query and, with DEBUG on, answer
    # with an HTML stack trace instead of the envelope.
    employee_id = int(raw) if raw.isdigit() else getattr(me(request), "id", None)
    employee = Employee.objects.filter(pk=employee_id).first() if employee_id else None
    if employee is None:
        return fail("Employee not found.", 404)

    start = parse_day(request.data.get("from_date"),
                      timezone.localdate().replace(day=1))
    end = parse_day(request.data.get("to_date"), timezone.localdate())

    days, cursor = [], start
    while cursor <= end:
        days.append(day_summary(employee, cursor))
        cursor += timedelta(days=1)
    present = sum(1 for d in days if d["punch_count"] > 0)

    # `onSuccess: (data) => data.employee_data` on both attendance instances.
    return ok({"employee_data": days, "rows": days, "count": len(days),
               "totalminutes": sum(d["totalminutes"] for d in days),
               "present_days": present, "absent_days": len(days) - present})


@api_view(["POST"])
def all_employee_attendance_data(request):
    """Everyone's totals for a single day."""
    day = parse_day(request.data.get("date") or request.data.get("att_date"),
                    timezone.localdate())
    rows = []
    for employee in Employee.objects.filter(
            is_deleted=False, is_active=True).select_related("department"):
        row = day_summary(employee, day)
        # This screen is a MUI data grid, which throws unless every row has a
        # unique `id`; `day_summary` is keyed by employee, not by row.
        row.setdefault("id", employee.id)
        row.setdefault("employee_id", employee.id)
        rows.append(row)
    return ok({"employee_data": rows, "rows": rows, "count": len(rows),
               "date": day.isoformat()})


@api_view(["POST"])
def punch_analysis(request):
    """Per-employee gap analysis for one day, as the chart screen expects."""
    day = parse_day(request.data.get("att_date"), timezone.localdate())
    employees = [
        day_summary(employee, day)
        for employee in Employee.objects.filter(
            is_deleted=False, is_active=True).select_related("department")
    ]
    return ok({"employees": employees, "rows": employees, "count": len(employees),
               "as_of": timezone.now().isoformat(), "date": day.isoformat()})


@api_view(["GET"])
def live_attendance(request):
    """Today, person by person: who is in, who has left and how many are absent."""
    from core.permissions import may_see_employees

    if not may_see_employees(request):
        return fail("You do not have permission to view live attendance.", 403)

    now = timezone.now()
    day = timezone.localdate()
    start, end = day_bounds(day)
    punches = {}
    for punch in Punch.objects.filter(punched_at__gte=start, punched_at__lt=end
                                      ).order_by("punched_at"):
        punches.setdefault(punch.employee_id, []).append(punch)
    sessions = {s.employee_id: s for s in WorkingSession.objects.filter(
        ended_at__isnull=True).select_related("project", "task")}

    def stamp(punch):
        return punch.punched_at.isoformat() if punch else None

    in_office, checked_out = [], []
    staff = list(Employee.objects.filter(
        is_deleted=False, is_active=True).select_related("department"))
    for employee in staff:
        today = punches.get(employee.id)
        if not today:
            continue
        last = today[-1]
        entry = next((p for p in reversed(today) if p.direction == DIRECTION_IN), None)
        is_in = last.direction == DIRECTION_IN
        session = sessions.get(employee.id)
        (in_office if is_in else checked_out).append({
            "employee_id": employee.id,
            "full_name": employee.display_name or employee.full_name,
            "emp_code": _numeric_code(employee),
            "dept_name": employee.department.name if employee.department else "",
            "first_punch": stamp(today[0]),
            "last_entry": stamp(entry),
            "last_punch": stamp(last),
            "punch_in_time": entry.punched_at.isoformat() if entry else None,
            "minutes_since_entry": int((now - entry.punched_at).total_seconds() // 60)
            if is_in else None,
            # Punches record the kind of device, not which office it is in.
            "last_office": None,
            "last_device_type": last.device_type,
            "last_terminal_alias": (last.device_type or "").capitalize(),
            "project": session.project.title if session and session.project else None,
            "task": session.task.title if session and session.task else None,
            "image": employee.image.url if employee.image else None,
        })

    return ok({
        "in_office": in_office, "checked_out": checked_out,
        "total_in_office": len(in_office), "total_checked_out": len(checked_out),
        "total_absent_today": len(staff) - len(in_office) - len(checked_out),
        "total_office_employees": len(staff),
        "rows": in_office, "count": len(in_office), "as_of": now.isoformat(),
    })


def _absentees_for(day):
    """Split a day's absences into full-day and half-day.

    Approved half-day leave is an absence the dashboard lists separately, so
    it is not simply excluded. Someone who punched in is present regardless.
    """
    from leave.models import STATUS_APPROVED, TYPE_HALFDAY, LeaveDate

    start, end = day_bounds(day)
    punched = set(Punch.objects.filter(punched_at__gte=start, punched_at__lt=end)
                  .values_list("employee_id", flat=True))

    half_day, full_day_leave = set(), set()
    for row in LeaveDate.objects.filter(
            date=day, leave__is_deleted=False,
            leave__leave_status=STATUS_APPROVED).select_related("leave"):
        kind = row.approved_leave_type or row.requested_leave_type
        if str(kind).lower() == "reject":
            continue
        target = half_day if kind == TYPE_HALFDAY else full_day_leave
        target.add(row.leave.employee_id)

    def entry(employee):
        return {
            "id": employee.id, "employee_id": employee.id,
            "firstName": employee.first_name, "lastName": employee.last_name,
            "full_name": employee.display_name or employee.full_name,
            # The General Attendance grid keys its rows on `emp_code`, and the
        # client runs it through `parseInt` first — so a blank or non-numeric
        # code becomes NaN, every row collides, and the screen goes blank.
        # Fall back to the employee id, which is always numeric.
        "emp_code": _numeric_code(employee),
            "dept_name": employee.department.name if employee.department else "",
            "image": employee.image.url if employee.image else None,
        }

    full_rows, half_rows = [], []
    for employee in Employee.objects.filter(
            is_deleted=False, is_active=True).select_related("department"):
        if employee.id in half_day:
            half_rows.append(entry(employee))
        elif employee.id in full_day_leave or employee.id not in punched:
            full_rows.append(entry(employee))

    return {
        "fullDayAbsenteeNames": full_rows,
        "halfDayAbsenteeNames": half_rows,
        "count": len(full_rows) + len(half_rows),
    }


@api_view(["GET"])
def absentees(request):
    """Today's absences, plus the next working day's.

    The dashboard shows "Tomorrow's absentees", skipping the weekend, so the
    next day is computed the same way the UI labels it.

    Scoped: the widget has no permission check of its own and simply hides on
    an empty payload, so an employee without people access gets nothing rather
    than the whole company's absence list.
    """
    from core.permissions import may_see_employees

    if not may_see_employees(request):
        empty = {"fullDayAbsenteeNames": [], "halfDayAbsenteeNames": [], "count": 0}
        return ok({"AbsenteeNames": {**empty, "tomorrow": empty},
                   "rows": [], "count": 0, "totalcount": 0})

    day = parse_day(request.query_params.get("date"), timezone.localdate())

    nxt = day + timedelta(days=1)
    while nxt.weekday() >= 5:  # Saturday or Sunday
        nxt += timedelta(days=1)

    today = _absentees_for(day)
    tomorrow = _absentees_for(nxt)
    rows = today["fullDayAbsenteeNames"] + today["halfDayAbsenteeNames"]

    return ok({
        "AbsenteeNames": {**today, "tomorrow": {**tomorrow, "date": nxt.isoformat()}},
        "rows": rows, "count": today["count"], "totalcount": today["count"],
        "date": day.isoformat(),
    })


@api_view(["POST"])
def monthly_attendance_report(request):
    """Per-employee totals for a month, for the export."""
    try:
        year = int(request.data.get("year") or timezone.localdate().year)
        month = int(request.data.get("month") or timezone.localdate().month)
    except (TypeError, ValueError):
        return fail("A valid year and month are required.")

    # `replace(month=99)` raises, and with DEBUG on that is an HTML stack
    # trace rather than the envelope.
    if not 1 <= month <= 12 or not 1900 <= year <= 2999:
        return fail("A valid year and month are required.")

    first = timezone.localdate().replace(year=year, month=month, day=1)
    next_month = (first.replace(day=28) + timedelta(days=4)).replace(day=1)
    last = next_month - timedelta(days=1)

    rows = []
    for employee in Employee.objects.filter(
            is_deleted=False, is_active=True).select_related("department"):
        worked = present = 0
        cursor = first
        while cursor <= last:
            summary = day_summary(employee, cursor)
            worked += summary["totalminutes"]
            present += 1 if summary["punch_count"] else 0
            cursor += timedelta(days=1)
        rows.append({
            "employee_id": employee.id,
            "full_name": employee.display_name or employee.full_name,
            # The General Attendance grid keys its rows on `emp_code`, and the
        # client runs it through `parseInt` first — so a blank or non-numeric
        # code becomes NaN, every row collides, and the screen goes blank.
        # Fall back to the employee id, which is always numeric.
        "emp_code": _numeric_code(employee),
            "dept_name": employee.department.name if employee.department else "",
            "totalminutes": worked, "present_days": present,
        })

    return ok({"rows": rows, "count": len(rows), "year": year, "month": month})


# --------------------------------------------------------------------------
# missed-punch alerts
# --------------------------------------------------------------------------

def _alert_row(alert):
    return {
        "id": alert.id, "employee_id": alert.employee_id,
        "full_name": alert.employee.display_name or alert.employee.full_name,
        "date": alert.date.isoformat(), "reason": alert.reason,
        "status": alert.status,
        "resolved_at": alert.resolved_at.isoformat() if alert.resolved_at else None,
    }


@api_view(["GET"])
def missed_punch_today(request):
    """Raise and return today's alerts for this viewer.

    Alerts are generated on read rather than by a job, so the screen is
    correct without a scheduler running.
    """
    employee = me(request)
    if employee is None:
        return ok({"rows": [], "count": 0})

    day = parse_day(request.query_params.get("date"), timezone.localdate())
    summary = day_summary(employee, day)

    if summary["is_missing_punch"]:
        alert, _ = MissedPunchAlert.objects.get_or_create(
            employee=employee, date=day,
            defaults={"reason": "An odd number of punches was recorded."})
    else:
        MissedPunchAlert.objects.filter(
            employee=employee, date=day, status=MissedPunchAlert.STATUS_OPEN).update(
            status=MissedPunchAlert.STATUS_RESOLVED, resolved_at=timezone.now())
        alert = None

    rows = [_alert_row(alert)] if alert else []
    return ok({"rows": rows, "count": len(rows), "has_alert": bool(rows)})


@api_view(["GET"])
def missed_punch_history(request):
    employee = me(request)
    queryset = MissedPunchAlert.objects.select_related("employee")
    if request.query_params.get("employee_id"):
        queryset = queryset.filter(employee_id=request.query_params["employee_id"])
    elif employee is not None:
        queryset = queryset.filter(employee=employee)

    rows = [_alert_row(alert) for alert in queryset[:200]]
    return ok({"history": rows, "rows": rows, "count": len(rows)})


@api_view(["POST"])
def missed_punch_add_leave(request):
    """Turn a missed-punch day into a half-day leave request."""
    from leave.models import TYPE_HALFDAY, Leave, LeaveDate

    employee = me(request)
    if employee is None:
        return fail("Only an employee can do this.", 403)

    day = parse_day(request.data.get("date"), timezone.localdate())
    leave = Leave.objects.create(
        employee=employee, leave_date=day, to_date=day,
        reason=request.data.get("reason") or "Missed punch",
        reason_type="leave",
        description=request.data.get("description") or "")
    LeaveDate.objects.create(leave=leave, date=day, requested_leave_type=TYPE_HALFDAY)

    MissedPunchAlert.objects.filter(employee=employee, date=day).update(
        status=MissedPunchAlert.STATUS_LEAVE, resolved_at=timezone.now())

    return ok({"leave_id": leave.id}, message="Leave applied for the missed punch.")


# --------------------------------------------------------------------------
# settings
# --------------------------------------------------------------------------

@api_view(["GET"])
def get_ip_setting(_request):
    rows = IpSettingSerializer(IpSetting.objects.filter(is_active=True), many=True).data
    return ok({"rows": rows, "count": len(rows)})


@api_view(["POST"])
def admin_setting(request):
    from core.permissions import may_see_employees

    if not may_see_employees(request):
        return fail("You do not have permission to change the office settings.", 403)
    """Replace the allowed office IPs with the list supplied."""
    addresses = request.data.get("ip_addresses") or request.data.get("ips") or []
    if isinstance(addresses, str):
        addresses = [a.strip() for a in addresses.split(",") if a.strip()]

    IpSetting.objects.update(is_active=False)
    for address in addresses:
        value = address.get("ip_address") if isinstance(address, dict) else address
        label = address.get("label", "") if isinstance(address, dict) else ""
        if value:
            IpSetting.objects.update_or_create(
                ip_address=value, defaults={"is_active": True, "label": label})

    rows = IpSettingSerializer(IpSetting.objects.filter(is_active=True), many=True).data
    return ok({"rows": rows, "count": len(rows)}, message="Settings saved successfully.")
