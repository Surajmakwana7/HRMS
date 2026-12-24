"""Timesheet endpoints.

The access rule in one line: **a timesheet belongs to the employee named on
it.** They read and write their own and decide when to share it with HR;
people access (HR) reads everybody's and writes nothing. There is no approval
step, so there is nothing for HR to do here but read. Nobody else sees a
sheet exists at all — an unauthorised id is a 404, not a 403, because whether
a colleague logged hours in March is not the caller's business.

Writes funnel through `_entry_target()` so the screen and AskHR take the same
path: both name a date, both get the right month's sheet, both hit the same
lock check. One code path means the assistant cannot quietly become a way
around a rule the UI enforces.
"""

import calendar
import csv
from datetime import date as date_cls

from django.db.models import Q
from django.http import HttpResponse
from django.utils import timezone
from rest_framework.decorators import api_view

from core.envelope import fail, ok
from core.params import as_id
from core.permissions import employee_of, may_see_employees
from workspace.models import Notification

from .models import MAX_HOURS_PER_DAY, Timesheet, TimesheetEntry
from .serializers import TimesheetEntrySerializer, TimesheetSerializer

CONTENT_FIELDS = ("task_title", "description", "work_type")


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------

def _context(request):
    return {"viewer": employee_of(request), "is_hr": may_see_employees(request),
            "request": request}


def _sheets(request):
    base = Timesheet.objects.filter(is_deleted=False).select_related(
        "employee").prefetch_related("entries")
    if may_see_employees(request) and request.query_params.get("scope") == "all":
        return base
    viewer = employee_of(request)
    if viewer is None:
        return base.none()
    return base.filter(employee=viewer)


def _get_sheet(request, pk, for_write=False):
    """The sheet, or the reason it is not available."""
    sheet = Timesheet.objects.filter(pk=as_id(pk), is_deleted=False).select_related(
        "employee").prefetch_related("entries").first()
    if sheet is None:
        return None, fail("Timesheet not found.", 404)
    viewer = employee_of(request)
    mine = viewer is not None and sheet.employee_id == viewer.id
    if not mine and not may_see_employees(request):
        return None, fail("Timesheet not found.", 404)
    if for_write and not mine:
        # HR reads sheets; it does not write somebody's hours for them.
        return None, fail("Only the employee can change their own timesheet.", 403)
    return sheet, None


def _parse_date(value):
    try:
        return date_cls.fromisoformat(str(value).strip()[:10])
    except (TypeError, ValueError):
        return None


def _parse_hours(value):
    try:
        hours = round(float(value), 2)
    except (TypeError, ValueError):
        return None, "Hours must be a number, like 2 or 1.5."
    if hours <= 0:
        return None, "Hours must be more than zero."
    if hours > MAX_HOURS_PER_DAY:
        return None, f"A single entry cannot be more than {MAX_HOURS_PER_DAY} hours."
    return hours, None


def _day_total(sheet, day, exclude_id=None):
    rows = sheet.entries.filter(date=day)
    if exclude_id:
        rows = rows.exclude(pk=exclude_id)
    return round(sum(float(e.hours) for e in rows), 2)


def _sheet_for(employee, day, create=True):
    """The month's sheet for a date, made on demand.

    Asking an employee to create March before they can log 2 March would be a
    step that exists only because the data model has one.
    """
    sheet = Timesheet.objects.filter(employee=employee, year=day.year,
                                     month=day.month, is_deleted=False).first()
    if sheet or not create:
        return sheet
    return Timesheet.objects.create(employee=employee, year=day.year, month=day.month)


def _one(request, sheet, message=None):
    sheet.refresh_from_db()
    data = TimesheetSerializer(sheet, context=_context(request)).data
    entries = TimesheetEntrySerializer(sheet.entries.all(), many=True).data
    data["entries"] = entries
    data["days"] = _days(sheet, entries)
    # Published under both keys for the same reason knowledge transfer is:
    # the table splices a row, the detail screen reads the body root.
    return ok({"timesheet": data, "sheet": data}, message=message)


def _days(sheet, entries):
    """Entries regrouped day-wise, which is how the screen and the CSV read."""
    buckets = {}
    for entry in entries:
        buckets.setdefault(entry["date"], []).append(entry)
    return [{"date": day,
             "hours": round(sum(float(e["hours"]) for e in rows), 2),
             "entries": rows}
            # Newest day first: the screen is read top-down and the most
            # recent work is what anyone is looking for.
            for day, rows in sorted(buckets.items(), reverse=True)]


def _notify_hr(title, body):
    """Tell the people who can actually read it that a month landed.

    Resolved from the role flags rather than a hard-coded list, so a new HR
    account is included the day it is created.
    """
    from accounts.models import Employee

    recipients = Employee.objects.filter(is_deleted=False).filter(
        Q(user__is_admin=True) | Q(role__is_access_to_employee=True)
        | Q(role__is_super_role=True)).distinct()
    Notification.objects.bulk_create([
        Notification(employee_id=person.id, title=title, body=body,
                     link="/timesheet")
        for person in recipients])


def _name(employee):
    return employee.display_name or employee.full_name


# --------------------------------------------------------------------------
# sheets
# --------------------------------------------------------------------------

@api_view(["GET"])
def timesheet_list(request):
    """The caller's monthly timesheets, newest month first.

    `year` and `status` filter. HR may pass `scope=all` for the whole
    organisation's, which is what makes the review queue possible.
    """
    queryset = _sheets(request)

    year = as_id(request.query_params.get("year"))
    if year:
        queryset = queryset.filter(year=year)

    status_filter = (request.query_params.get("status") or "").strip()
    if status_filter:
        queryset = queryset.filter(status__in=[s for s in status_filter.split(",") if s])

    employee_id = as_id(request.query_params.get("employee_id"))
    if employee_id and may_see_employees(request):
        queryset = queryset.filter(employee_id=employee_id)

    rows = TimesheetSerializer(queryset, many=True, context=_context(request)).data
    return ok({"rows": rows, "count": len(rows), "timesheets": rows})


@api_view(["GET"])
def timesheet_summary(request):
    """Counts and hours for the page's header chips."""
    viewer = employee_of(request)
    if viewer is None:
        # Same keys as the real thing, zeroed. A caller with no employee
        # record is rare, but a summary that changes shape depending on who
        # asks makes the screen branch on something it should not have to.
        empty = {"months": 0, "draft": 0, "shared": 0, "hours_this_month": 0,
                 "current_month_id": None, "shared_with_hr": 0}
        return ok({"summary": empty, **empty})

    mine = Timesheet.objects.filter(employee=viewer, is_deleted=False)
    today = timezone.localdate()
    current = mine.filter(year=today.year, month=today.month).first()
    hours = 0
    if current:
        hours = round(sum(float(e.hours) for e in current.entries.all()), 2)

    summary = {
        "months": mine.count(),
        "draft": mine.filter(status=Timesheet.DRAFT).count(),
        "shared": mine.filter(status=Timesheet.SHARED).count(),
        "hours_this_month": hours,
        "current_month_id": current.id if current else None,
        # Only meaningful for HR; zero for everyone else rather than absent,
        # so the chip row does not have to branch on the role.
        "shared_with_hr": (Timesheet.objects.filter(
            is_deleted=False, status=Timesheet.SHARED).count()
            if may_see_employees(request) else 0),
    }
    return ok({"summary": summary, **summary})


@api_view(["POST", "DELETE"])
def timesheet_collection(request):
    """POST creates the month's sheet; DELETE removes an empty draft.

    POST takes `year` and `month`, defaulting to the current month. Asking
    twice for the same month returns the existing sheet rather than failing —
    the button is "open March", not "create a duplicate".
    """
    viewer = employee_of(request)
    if viewer is None:
        return fail("Only an employee can keep a timesheet.", 403)

    if request.method == "DELETE":
        sheet, error = _get_sheet(request, request.data.get("id"), for_write=True)
        if error:
            return error
        if sheet.status != Timesheet.DRAFT:
            return fail("Take it back from HR before deleting it.", 400)
        if sheet.entries.exists():
            return fail("Remove the entries first — a timesheet with hours on "
                        "it is a record.", 400)
        sheet.is_deleted = True
        sheet.save(update_fields=["is_deleted", "updatedAt"])
        return ok({"deleted_id": sheet.id}, message="Timesheet deleted.")

    today = timezone.localdate()
    year = as_id(request.data.get("year")) or today.year
    month = as_id(request.data.get("month")) or today.month
    if not 1 <= month <= 12:
        return fail("Month must be between 1 and 12.", 400)
    if not 2000 <= year <= 2100:
        return fail("That year does not look right.", 400)

    sheet = Timesheet.objects.filter(employee=viewer, year=year, month=month,
                                     is_deleted=False).first()
    if sheet:
        return _one(request, sheet, message=f"{sheet.period_label} is already open.")

    sheet = Timesheet.objects.create(employee=viewer, year=year, month=month,
                                     note=(request.data.get("note") or "").strip())
    return _one(request, sheet, message=f"{sheet.period_label} timesheet created.")


@api_view(["GET", "PUT"])
def timesheet_detail(request, pk):
    """GET the month with its entries grouped day-wise; PUT edits the note."""
    if request.method == "GET":
        sheet, error = _get_sheet(request, pk)
        if error:
            return error
        return _one(request, sheet)

    sheet, error = _get_sheet(request, pk, for_write=True)
    if error:
        return error
    if not sheet.is_editable:
        return fail("This timesheet is shared with HR. Take it back first.", 400)
    sheet.note = (request.data.get("note") or "").strip()
    sheet.save(update_fields=["note", "updatedAt"])
    return _one(request, sheet, message="Timesheet updated.")


# --------------------------------------------------------------------------
# entries
# --------------------------------------------------------------------------

def _entry_target(request, day):
    """The sheet a dated entry belongs in, or a reason it cannot be written.

    Shared by the screen and by AskHR, so an entry logged by talking obeys
    exactly the rules an entry typed into the table does.
    """
    viewer = employee_of(request)
    if viewer is None:
        return None, fail("Only an employee can keep a timesheet.", 403)
    sheet = _sheet_for(viewer, day)
    if not sheet.is_editable:
        return None, fail(f"{sheet.period_label} is shared with HR and cannot "
                          "be changed. Take it back first.", 400)
    return sheet, None


@api_view(["POST"])
def timesheet_entry_collection(request):
    """Log a day's work.

    `date` (YYYY-MM-DD, defaults to today) and `task_title` are required;
    `hours`, `description`, `work_type`, `project_id` and `task_id` are
    optional. The month's sheet is created automatically if it does not exist
    yet, so logging never needs a setup step.
    """
    day = _parse_date(request.data.get("date") or timezone.localdate().isoformat())
    if day is None:
        return fail("Date must be in YYYY-MM-DD form.", 400)

    sheet, error = _entry_target(request, day)
    if error:
        return error

    title = (request.data.get("task_title") or request.data.get("task") or "").strip()
    if not title:
        return fail("Say what you worked on.", 400)

    hours, message = _parse_hours(request.data.get("hours") or 0)
    if message:
        return fail(message, 400)

    if _day_total(sheet, day) + hours > MAX_HOURS_PER_DAY:
        return fail(f"That would put {day.isoformat()} over "
                    f"{MAX_HOURS_PER_DAY} hours.", 400)

    entry = TimesheetEntry.objects.create(
        timesheet=sheet, date=day, task_title=title[:200],
        description=(request.data.get("description") or "").strip(),
        hours=hours,
        work_type=(request.data.get("work_type") or "").strip()[:60],
        project_id=as_id(request.data.get("project_id")),
        task_id=as_id(request.data.get("task_id")),
    )
    message = f"Logged {hours}h on {day.strftime('%d %b')}."
    # The table wants the whole month back so it can re-render day groups in
    # one round trip; AskHR only needs the row it just wrote.
    if request.data.get("return") == "sheet":
        return _one(request, sheet, message=message)
    return ok({"entry": TimesheetEntrySerializer(entry).data,
               "timesheet_id": sheet.id,
               "day_hours": _day_total(sheet, day)}, message=message)


@api_view(["PUT", "DELETE"])
def timesheet_entry_detail(request, pk):
    """Edit or remove one logged entry, while its month is still open."""
    entry = TimesheetEntry.objects.filter(pk=as_id(pk)).select_related(
        "timesheet").first()
    if entry is None:
        return fail("Entry not found.", 404)

    viewer = employee_of(request)
    if viewer is None or entry.timesheet.employee_id != viewer.id:
        return fail("Entry not found.", 404)
    if not entry.timesheet.is_editable:
        return fail(f"{entry.timesheet.period_label} is shared with HR. Take "
                    "it back before changing it.", 400)

    if request.method == "DELETE":
        entry_id = entry.id
        entry.delete()
        return ok({"deleted_id": entry_id}, message="Entry removed.")

    data = request.data
    if "date" in data:
        day = _parse_date(data.get("date"))
        if day is None:
            return fail("Date must be in YYYY-MM-DD form.", 400)
        if (day.year, day.month) != (entry.timesheet.year, entry.timesheet.month):
            return fail("That date is in a different month. Log it there "
                        "instead.", 400)
        entry.date = day

    if "hours" in data:
        hours, message = _parse_hours(data.get("hours"))
        if message:
            return fail(message, 400)
        if _day_total(entry.timesheet, entry.date, exclude_id=entry.id) + hours \
                > MAX_HOURS_PER_DAY:
            return fail(f"That would put {entry.date.isoformat()} over "
                        f"{MAX_HOURS_PER_DAY} hours.", 400)
        entry.hours = hours

    for field in CONTENT_FIELDS:
        if field in data:
            setattr(entry, field, (data.get(field) or "").strip())
    if not entry.task_title:
        return fail("Say what you worked on.", 400)
    for field in ("project_id", "task_id"):
        if field in data:
            setattr(entry, field, as_id(data.get(field)))

    entry.save()
    return ok({"entry": TimesheetEntrySerializer(entry).data,
               "timesheet_id": entry.timesheet_id,
               "day_hours": _day_total(entry.timesheet, entry.date)},
              message="Entry updated.")


# --------------------------------------------------------------------------
# lifecycle
# --------------------------------------------------------------------------

@api_view(["PUT"])
def timesheet_share(request, pk):
    """Share the month with HR. Rows freeze while it is shared.

    There is nothing to approve: this hands HR a finished month, and the
    employee can take it back if they spot a mistake.
    """
    sheet, error = _get_sheet(request, pk, for_write=True)
    if error:
        return error
    if sheet.status == Timesheet.SHARED:
        return fail("That month is already shared with HR.", 400)
    if not sheet.entries.exists():
        return fail("There is nothing on this timesheet yet.", 400)

    sheet.status = Timesheet.SHARED
    sheet.shared_at = timezone.now()
    sheet.save(update_fields=["status", "shared_at", "updatedAt"])

    _notify_hr(f"{_name(sheet.employee)} shared a timesheet",
               f"{sheet.period_label} — "
               f"{round(sum(float(e.hours) for e in sheet.entries.all()), 2)} hours.")
    return _one(request, sheet,
                message=f"{sheet.period_label} shared with HR.")


@api_view(["PUT"])
def timesheet_unshare(request, pk):
    """Take the month back so it can be corrected, then share it again.

    The owner's own escape hatch. With no approver in the loop, a sheet that
    froze permanently on sharing would strand anybody who mistyped an hour.
    """
    sheet, error = _get_sheet(request, pk, for_write=True)
    if error:
        return error
    if sheet.status != Timesheet.SHARED:
        return fail("That month is not shared.", 400)

    sheet.status = Timesheet.DRAFT
    sheet.shared_at = None
    sheet.save(update_fields=["status", "shared_at", "updatedAt"])
    return _one(request, sheet,
                message=f"{sheet.period_label} taken back. It is editable again.")


# --------------------------------------------------------------------------
# export
# --------------------------------------------------------------------------

@api_view(["GET"])
def timesheet_export(request, pk):
    """The month as a CSV download.

    This is the one endpoint that does not return the flat JSON body — it
    returns `text/csv` with a filename, because the browser is meant to save
    it rather than the client parse it.
    """
    sheet, error = _get_sheet(request, pk)
    if error:
        return error

    filename = (f"timesheet-{_name(sheet.employee).replace(' ', '-').lower()}-"
                f"{sheet.year}-{sheet.month:02d}.csv")
    response = HttpResponse(content_type="text/csv")
    response["Content-Disposition"] = f'attachment; filename="{filename}"'

    writer = csv.writer(response)
    writer.writerow(["Date", "Day", "Task", "Project", "Work type", "Hours",
                     "Description"])
    for entry in sheet.entries.select_related("project").all():
        writer.writerow([
            entry.date.isoformat(),
            calendar.day_name[entry.date.weekday()],
            entry.task_title,
            entry.project.title if entry.project_id else "",
            entry.work_type,
            f"{float(entry.hours):g}",
            entry.description.replace("\n", " ").strip(),
        ])
    total = round(sum(float(e.hours) for e in sheet.entries.all()), 2)
    writer.writerow([])
    writer.writerow(["", "", "", "", "Total", f"{total:g}", ""])
    return response
