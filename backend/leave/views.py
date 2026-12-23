"""Leave, balances, holidays and the Excel balance importer.

Response keys follow the recovered client:
  `/leave/{id}/`            listPath "data.rows"  -> {rows, count}
  `/leave-dates/{id}`       -> {leavedates: [...]}
  `/get-holidays`           onSuccess data.data   -> {data: [...]}
  `/missed-punch-alert/...` lives in the attendance app
"""

from datetime import date as date_cls
from datetime import datetime

import json
from zoneinfo import ZoneInfo

from django.db import transaction
from django.utils.dateparse import parse_datetime
from django.db.models import F, Q
from django.utils import timezone
from rest_framework.decorators import api_view

from accounts.models import Employee
from core.envelope import fail, ok
from core.permissions import may_see_employees
from core.params import as_id
from core.views import SearchSortListView, parse_client_date

from .balance import financial_year_of
from .models import (
    STATUS_APPROVED,
    STATUS_REJECT,
    STATUS_REQUEST,
    TYPE_FULLDAY,
    TYPE_LEAVE,
    ExcelLeaveDiscrepancy,
    ExcelLeaveRow,
    ExcelLeaveUpload,
    Holiday,
    Leave,
    LeaveBalance,
    LeaveMonthBalance,
    LeaveDate,
)
from .serializers import (
    ExcelLeaveDiscrepancySerializer,
    ExcelLeaveRowSerializer,
    ExcelLeaveUploadSerializer,
    HolidaySerializer,
    LeaveBalanceSerializer,
    LeaveMonthBalanceSerializer,
    LeaveDateSerializer,
    LeaveSerializer,
)

# The server clock is UTC; the offices are in India.
OFFICE_TZ = ZoneInfo("Asia/Kolkata")


def leaves():
    return Leave.objects.filter(is_deleted=False).select_related("employee").prefetch_related(
        "leavedates")


def current_employee(request):
    return getattr(request.user, "employee", None)


def parse_date(value):
    """Accept the several shapes the client sends.

    The add dialog formats days with moment's `LL` ("January 5, 2026") while
    the header dates use ISO, so both have to parse.
    """
    if value in (None, ""):
        return None
    if isinstance(value, date_cls):
        return value
    text = str(value).strip()
    for fmt in ("%Y-%m-%d", "%B %d, %Y", "%d %B %Y", "%Y-%m-%dT%H:%M:%S",
                "%Y-%m-%dT%H:%M:%S.%fZ", "%Y-%m-%dT%H:%M:%SZ"):
        try:
            return datetime.strptime(text[:len(fmt) + 8], fmt).date()
        except ValueError:
            continue
    try:
        return datetime.fromisoformat(text.replace("Z", "+00:00")).date()
    except ValueError:
        return None


# --------------------------------------------------------------------------
# leave requests
# --------------------------------------------------------------------------

def filter_leaves(queryset, params):
    """The Leave Requests filters: status, employee and date range."""
    status = params.get("status")
    if status == "approved_with_changes":
        # Not a stored status: approved, but a day was given another type.
        changed = LeaveDate.objects.exclude(approved_leave_type__isnull=True).exclude(
            approved_leave_type="").exclude(approved_leave_type=F("requested_leave_type"))
        queryset = queryset.filter(leave_status=STATUS_APPROVED,
                                   pk__in=changed.values("leave_id"))
    elif status:
        queryset = queryset.filter(leave_status=status)

    if str(params.get("employee_id") or "").isdigit():
        queryset = queryset.filter(employee_id=params["employee_id"])

    # A leave matches when any part of it falls inside the range.
    start = parse_client_date(params.get("startDate"))
    end = parse_client_date(params.get("endDate"))
    if start:
        queryset = queryset.filter(Q(to_date__gte=start) | Q(leave_date__gte=start))
    if end:
        queryset = queryset.filter(leave_date__lte=end)
    return queryset


class LeaveListView(SearchSortListView):
    """`/leave/{id}/` — id is the employee, or 0/absent for everyone."""

    serializer_class = LeaveSerializer
    search_fields = ["reason", "description", "employee__first_name", "employee__last_name"]
    sort_fields = ["leave_date", "leave_status", "createdAt"]
    default_ordering = "-leave_date"

    def get_queryset(self):
        from core.permissions import may_see_employees

        queryset = leaves()
        raw_id = str(self.kwargs.get("pk", "")).strip()

        # The page fires once before `getUserData` resolves, so the id arrives
        # as the literal "undefined". That is "nobody yet", not an error.
        if not raw_id.isdigit():
            return queryset.none()

        employee_id = int(raw_id)
        viewer = current_employee(self.request)
        if not may_see_employees(self.request):
            # Without people access an employee sees only their own leave,
            # whatever id the URL asks for.
            if viewer is None or viewer.id != employee_id:
                return queryset.none()
        queryset = queryset.filter(employee_id=employee_id)

        params = self.request.query_params
        if params.get("leave_status"):
            queryset = queryset.filter(leave_status=params["leave_status"])
        if params.get("year"):
            queryset = queryset.filter(leave_date__year=params["year"])
        if params.get("month"):
            queryset = queryset.filter(leave_date__month=params["month"])
        if params.get("from"):
            start = parse_date(params["from"])
            if start:
                queryset = queryset.filter(leave_date__gte=start)
        if params.get("to"):
            end = parse_date(params["to"])
            if end:
                queryset = queryset.filter(leave_date__lte=end)
        return queryset


class CompanyLeaveListView(LeaveListView):
    """Routes without an employee id: everyone's leave for people with
    employee access, otherwise only the caller's own."""

    def get_queryset(self):
        from core.permissions import may_see_employees

        queryset = leaves()
        if not may_see_employees(self.request):
            viewer = current_employee(self.request)
            queryset = queryset.filter(employee_id=viewer.id) if viewer else queryset.none()
        return filter_leaves(queryset, self.request.query_params)


class PendingLeaveListView(CompanyLeaveListView):
    def get_queryset(self):
        return super().get_queryset().filter(leave_status=STATUS_REQUEST)


class LeaveRequestDetailsView(CompanyLeaveListView):
    """Same list, used by the approver screen; acknowledgement state matters
    there so unacknowledged requests come first."""

    def get_queryset(self):
        return super().get_queryset().order_by("acknowledged_at", "-leave_date")


def _write_leave_dates(leave, raw_dates):
    """Replace the per-day rows from the client's `leave_dates` payload.

    Elements look like {date, leaveValue, id?, leave_id?}; `leaveValue` is the
    requested type.
    """
    leave.leavedates.all().delete()
    rows = []
    for entry in raw_dates or []:
        if isinstance(entry, str):
            day, kind = parse_date(entry), TYPE_FULLDAY
        else:
            day = parse_date(entry.get("date"))
            kind = entry.get("leaveValue") or entry.get("requested_leave_type") or TYPE_FULLDAY
        if day is None:
            continue
        rows.append(LeaveDate(leave=leave, date=day,
                              requested_leave_type=kind,
                              approved_leave_type=entry.get("approved_leave_type")
                              if isinstance(entry, dict) else None))
    if rows:
        LeaveDate.objects.bulk_create(rows, ignore_conflicts=True)


@api_view(["POST", "PUT", "DELETE"])
def leave_collection(request):
    """`/leave` carries create, update and delete; the id travels in the body."""
    if request.method == "DELETE":
        # The table is multi-select, so `id` is always a list — even for a
        # single row, where it arrives as `[id]`.
        raw = request.data.get("id")
        ids = raw if isinstance(raw, (list, tuple)) else [raw]
        ids = [int(i) for i in ids if str(i).isdigit()]
        if not ids:
            return fail("No leave was selected.")

        from core.permissions import may_see_employees

        queryset = leaves().filter(pk__in=ids)
        viewer = current_employee(request)
        if not may_see_employees(request):
            # An employee may only withdraw their own leave, and only while
            # it is still pending — an approved day has already been counted.
            if viewer is None:
                return fail("Only an employee can withdraw leave.", 403)
            queryset = queryset.filter(employee=viewer, leave_status=STATUS_REQUEST)

        found = list(queryset)
        if not found:
            return fail("Leave not found, or it can no longer be withdrawn.", 404)

        for leave in found:
            leave.is_deleted = True
            leave.save(update_fields=["is_deleted", "updatedAt"])
            _sync_balance(leave)
        return ok({"deleted": len(found), "is_last_leave": True},
                  message="Leave deleted successfully.")

    data = request.data
    start = parse_date(data.get("leave_date"))
    if start is None:
        return fail("A valid leave date is required.")

    if request.method == "PUT":
        leave = leaves().filter(pk=data.get("id") or data.get("leave_id")).first()
        if leave is None:
            return fail("Leave not found.", 404)
    else:
        from core.permissions import may_see_employees

        viewer = current_employee(request)
        employee_id = data.get("employee_id") or getattr(viewer, "id", None)
        # Only an admin screen books leave for somebody else.
        if viewer is not None and not may_see_employees(request) \
                and str(employee_id) != str(viewer.id):
            employee_id = viewer.id
        if not employee_id:
            return fail("An employee is required.")
        if not Employee.objects.filter(pk=employee_id, is_deleted=False).exists():
            return fail("Employee not found.", 404)
        leave = Leave(employee_id=employee_id)

    leave.leave_date = start
    leave.to_date = parse_date(data.get("to_date")) or start
    leave.reason = data.get("reason") or ""
    leave.reason_type = data.get("reason_type") or "leave"
    leave.type = data.get("type") or TYPE_LEAVE
    leave.description = data.get("description") or ""
    leave.is_sandwich = bool(data.get("is_sandwich"))
    leave.save()

    _write_leave_dates(leave, data.get("leave_dates"))
    leave.refresh_from_db()

    message = "Leave updated successfully." if request.method == "PUT" \
        else "Leave applied successfully."
    return ok({"leave": LeaveSerializer(leave).data}, message=message)


@api_view(["PUT"])
def update_leave_status(request, pk):
    """Approve or reject a request, and stamp each day's approved type.

    The client sends the whole `leave` array back with `approved_leave_type`
    already decided per day, so those values are trusted and written through.
    """
    leave = leaves().filter(pk=pk).first()
    if leave is None:
        return fail("Leave not found.", 404)

    from core.permissions import may_see_employees

    # Deciding a leave request is an approver's job. Without people access an
    # employee may not act on anyone's request — including their own.
    if not may_see_employees(request):
        return fail("You do not have permission to decide a leave request.", 403)

    status = (request.data.get("leave_status") or "").strip()
    if status not in (STATUS_APPROVED, STATUS_REJECT, STATUS_REQUEST):
        return fail("Unknown leave status.")

    for entry in request.data.get("leave") or []:
        if not isinstance(entry, dict) or not entry.get("id"):
            continue
        LeaveDate.objects.filter(pk=entry["id"], leave=leave).update(
            approved_leave_type=entry.get("approved_leave_type"))

    if not (request.data.get("leave") or []):
        # No per-day detail: approving keeps what was asked for, rejecting
        # marks every day rejected.
        for day in leave.leavedates.all():
            day.approved_leave_type = (day.requested_leave_type
                                       if status == STATUS_APPROVED else "Reject")
            day.save(update_fields=["approved_leave_type", "updatedAt"])

    leave.leave_status = status
    leave.actioned_by = current_employee(request)
    leave.save(update_fields=["leave_status", "actioned_by", "updatedAt"])

    _sync_balance(leave)
    leave.refresh_from_db()
    verb = "approved" if status == STATUS_APPROVED else "rejected"
    return ok({"leave": LeaveSerializer(leave).data},
              message=f"Leave {verb} successfully.")


@api_view(["PUT"])
def acknowledge_leave(request, pk):
    leave = leaves().filter(pk=pk).first()
    if leave is None:
        return fail("Leave not found.", 404)
    leave.acknowledged_at = timezone.now()
    leave.acknowledged_by = current_employee(request)
    leave.save(update_fields=["acknowledged_at", "acknowledged_by", "updatedAt"])
    return ok({"leave": LeaveSerializer(leave).data}, message="Leave acknowledged.")


@api_view(["GET"])
def leave_dates(_request, pk):
    leave = leaves().filter(pk=pk).first()
    if leave is None:
        return fail("Leave not found.", 404)
    rows = LeaveDateSerializer(leave.leavedates.all(), many=True).data
    # `onSuccess` reads `data.leave_dates` here, while a leave row nests the
    # same list as `leavedates`. The client is inconsistent, so both are sent.
    return ok({"leave_dates": rows, "leavedates": rows,
               "rows": rows, "count": len(rows)})


@api_view(["PUT"])
def update_leave_date(request):
    """Rewrite the per-day types of one request.

    The editor posts three buckets rather than one date:

        {leave_id, fullDayLeaves: [id, ...],
         firstHalf:  [{id, requested_leave_type}, ...],
         secondHalf: [{id, requested_leave_type}, ...], is_admin}

    The bucket decides the value, so the `requested_leave_type` inside each
    entry is redundant and is not trusted. An approver's edit also settles
    `approved_leave_type`; an employee editing their own pending request only
    changes what they are asking for.
    """
    leave = leaves().filter(pk=request.data.get("leave_id")).first()
    if leave is None:
        return fail("Leave not found.", 404)

    viewer = current_employee(request)
    from core.permissions import may_see_employees

    is_approver = bool(request.data.get("is_admin")) or may_see_employees(request)
    if not is_approver:
        if viewer is None or leave.employee_id != viewer.id:
            return fail("You can only change your own leave.", 403)
        if leave.leave_status != STATUS_REQUEST:
            return fail("This leave has already been actioned.")

    def ids_of(bucket):
        out = []
        for entry in request.data.get(bucket) or []:
            raw = entry.get("id") if isinstance(entry, dict) else entry
            if str(raw).isdigit():
                out.append(int(raw))
        return out

    updates = {
        TYPE_FULLDAY: ids_of("fullDayLeaves"),
        "firstHalf": ids_of("firstHalf"),
        "secondHalf": ids_of("secondHalf"),
    }
    if not any(updates.values()):
        return fail("No leave dates were provided.")

    changed = 0
    for kind, date_ids in updates.items():
        if not date_ids:
            continue
        fields = {"requested_leave_type": kind}
        if is_approver:
            fields["approved_leave_type"] = kind
        changed += LeaveDate.objects.filter(
            pk__in=date_ids, leave=leave).update(**fields)

    _sync_balance(leave)
    leave.refresh_from_db()
    return ok({"leave": LeaveSerializer(leave).data, "updated": changed},
              message="Leave dates updated successfully.")


@api_view(["DELETE"])
def delete_leave_date(request):
    day = LeaveDate.objects.filter(pk=request.data.get("id")).first()
    if day is None:
        return fail("Leave date not found.", 404)
    leave = day.leave
    day.delete()
    if not leave.leavedates.exists():
        # A request with no days left is meaningless; drop it with the day.
        leave.is_deleted = True
        leave.save(update_fields=["is_deleted", "updatedAt"])
    _sync_balance(leave)
    return ok(message="Leave date deleted successfully.")


# --------------------------------------------------------------------------
# balances
# --------------------------------------------------------------------------

def _sync_balance(leave):
    """Recompute the employee's `used` figure for the leave's year.

    Derived from approved requests rather than incremented, so repeated
    approve/reject cycles cannot drift.
    """
    employee_id, year = leave.employee_id, leave.leave_date.year
    used = 0.0
    for other in Leave.objects.filter(employee_id=employee_id, is_deleted=False,
                                      leave_status=STATUS_APPROVED, type=TYPE_LEAVE,
                                      leave_date__year=year).prefetch_related("leavedates"):
        used += other.total_days

    balance, _ = LeaveBalance.objects.get_or_create(employee_id=employee_id, year=year)
    balance.used = used
    balance.save(update_fields=["used", "updatedAt"])


class LeaveBalanceListView(SearchSortListView):
    serializer_class = LeaveBalanceSerializer
    search_fields = ["employee__first_name", "employee__last_name", "employee__employee_code"]
    sort_fields = ["year", "allotted", "used", "createdAt"]
    default_ordering = "-year"

    def get_queryset(self):
        queryset = LeaveBalance.objects.select_related("employee").filter(
            employee__is_deleted=False)
        params = self.request.query_params
        if params.get("year"):
            queryset = queryset.filter(year=params["year"])
        if params.get("employee_id"):
            queryset = queryset.filter(employee_id=params["employee_id"])
        return queryset


@api_view(["PUT"])
def update_leave_balance(request):
    # A leave balance is the entitlement itself: anyone who can set it can
    # award themselves leave. HR only.
    if not may_see_employees(request):
        return fail("You do not have permission to change a leave balance.", 403)

    balance = LeaveBalance.objects.filter(pk=as_id(request.data.get("id"))).first()
    if balance is None:
        employee_id = request.data.get("employee_id")
        year = request.data.get("year") or timezone.localdate().year
        if not employee_id:
            return fail("An employee is required.")
        balance, _ = LeaveBalance.objects.get_or_create(employee_id=employee_id, year=year)

    for field in ("allotted", "used", "carried_forward"):
        if field in request.data and request.data[field] not in (None, ""):
            setattr(balance, field, request.data[field])
    balance.save()
    return ok({"leaveBalance": LeaveBalanceSerializer(balance).data},
              message="Leave balance updated successfully.")


@api_view(["PUT"])
def recompute_leave_balance(request):
    """Rebuild `used` for everyone in a year from approved requests."""
    year = int(request.data.get("year") or timezone.localdate().year)
    touched = 0
    for employee in Employee.objects.filter(is_deleted=False):
        used = 0.0
        for leave in Leave.objects.filter(employee=employee, is_deleted=False,
                                          leave_status=STATUS_APPROVED, type=TYPE_LEAVE,
                                          leave_date__year=year).prefetch_related("leavedates"):
            used += leave.total_days
        balance, _ = LeaveBalance.objects.get_or_create(employee=employee, year=year)
        balance.used = used
        balance.save(update_fields=["used", "updatedAt"])
        touched += 1
    return ok({"updated": touched}, message=f"Recomputed {touched} balances for {year}.")


class LeaveBalanceSheetView(LeaveBalanceListView):
    """Same data, one row per employee for the year, including employees who
    have no balance row yet."""

    pagination_class = None

    def list(self, request, *args, **kwargs):
        year = int(request.query_params.get("year") or timezone.localdate().year)
        rows = []
        for employee in Employee.objects.filter(is_deleted=False, is_active=True):
            balance, _ = LeaveBalance.objects.get_or_create(employee=employee, year=year)
            rows.append(LeaveBalanceSerializer(balance).data)
        return ok({"rows": rows, "count": len(rows)})


@api_view(["GET"])
def excel_leave_employee(request, pk):
    """`/excel-leave-employee/{employee}?year=` — the Balance screen's ledger.

    `year` names the financial year by the April it opened, and the rows come
    back under `leaveBalance`, which is what the screen reads.
    """
    from core.permissions import employee_of, may_see_employees

    from .balance import financial_year_months, recompute

    raw = str(pk).strip()
    if not raw.isdigit():
        return fail("No employee was given.", 400)

    employee = Employee.objects.filter(pk=int(raw)).first()
    if employee is None:
        return fail("Employee not found.", 404)

    viewer = employee_of(request)
    # A leave ledger is personal. Without people access you only see your own.
    if not may_see_employees(request) and (viewer is None or viewer.id != employee.id):
        return fail("You may only view your own leave balance.", 403)

    year_raw = str(request.query_params.get("year") or "").strip()
    start_year = int(year_raw) if year_raw.isdigit() else financial_year_of(date_cls.today())

    recompute(employee, start_year)
    months = financial_year_months(start_year)
    rows = LeaveMonthBalanceSerializer(
        LeaveMonthBalance.objects.filter(
            employee=employee,
            year__in={y for y, _ in months},
        ).order_by("year", "month"),
        many=True).data
    # Keep only the financial year asked for: a calendar year filter would
    # pull in January-March of the wrong one.
    wanted = set(months)
    rows = [r for r in rows if (r["year"], r["month"]) in wanted]

    return ok({"leaveBalance": rows, "rows": rows, "count": len(rows)})


# --------------------------------------------------------------------------
# holidays
# --------------------------------------------------------------------------

@api_view(["GET"])
def get_holidays(request):
    queryset = Holiday.objects.filter(is_active=True)
    if request.query_params.get("year"):
        queryset = queryset.filter(date__year=request.query_params["year"])
    rows = HolidaySerializer(queryset, many=True).data
    year = request.query_params.get("year")
    # Two readers, two shapes: `AI_getHolidays` takes `data.data`, while the
    # calendar screen fetches raw and reads `data.holidays`. `id` is the year's
    # sheet, and only a sheet with rows has one: it picks PUT over POST.
    sheet = int(year) if rows and str(year or "").isdigit() else None
    return ok({"data": {"id": sheet, "holidays": rows, "rows": rows}, "holidays": rows,
               "rows": rows, "count": len(rows)})


def _save_year(request):
    """The screen edits a year at once and posts every row that should remain."""
    from core.permissions import may_see_employees

    if not may_see_employees(request):
        return fail("You do not have permission to change holidays.", 403)
    try:
        year = int(request.data.get("year"))
        rows = request.data.get("holidays")
        rows = json.loads(rows) if isinstance(rows, str) else list(rows)
        wanted = []
        for row in rows:
            # The picker's dates arrive as UTC instants of local midnight.
            when = parse_datetime(str(row["date"]))
            day = when.astimezone(OFFICE_TZ).date() if when and when.tzinfo \
                else date_cls.fromisoformat(str(row["date"])[:10])
            name = str(row.get("description") or "").strip()
            if not name or day.year != year:
                return fail("Every holiday needs a name and a date in that year.")
            wanted.append((row.get("id"), day, name))
    except (TypeError, ValueError, KeyError, AttributeError):
        return fail("A valid year and list of holidays are required.")

    current = {h.id: h for h in Holiday.objects.filter(is_active=True, date__year=year)}
    with transaction.atomic():
        for key, day, name in wanted:
            holiday = current.pop(key, None) if isinstance(key, int) else None
            holiday = holiday or Holiday()
            holiday.date, holiday.name = day, name
            holiday.save()
        Holiday.objects.filter(pk__in=current).update(is_active=False)
    saved = HolidaySerializer(
        Holiday.objects.filter(is_active=True, date__year=year), many=True).data
    return ok({"data": {"id": year if saved else None, "holidays": saved, "rows": saved}},
              message="Holidays saved successfully.")


@api_view(["POST"])
def create_holiday(request):
    return _save_year(request)


@api_view(["PUT"])
def holiday_detail(request, pk):
    return _save_year(request)


# --------------------------------------------------------------------------
# Excel balance import
# --------------------------------------------------------------------------

LEDGER_FIELDS = ("prev_leave_balance", "leave_taken", "paid_leave", "extra_days",
                 "leave_balance", "paid_days")


@api_view(["GET", "POST"])
def excel_leave(request):
    """GET lists one month of the HR Leave Report; POST imports a workbook.

    The first row names the columns: employee_code or employee_name, month,
    year, prev_leave_balance, leave_taken, paid_leave, extra_days,
    leave_balance, paid_days. A row that matches nobody is reported back
    instead of failing the file, because these sheets are maintained by hand.
    """
    if not may_see_employees(request):
        return fail("You do not have access to the leave report.", 403)
    if request.method == "GET":
        queryset = ExcelLeaveRow.objects.select_related("employee")
        for param in ("upload_id", "month", "year"):
            if as_id(request.query_params.get(param)):
                queryset = queryset.filter(**{param: as_id(request.query_params[param])})
        if request.query_params.get("employee_name"):
            queryset = queryset.filter(
                employee_name__icontains=request.query_params["employee_name"])
        rows = ExcelLeaveRowSerializer(queryset, many=True).data
        return ok({"data": rows, "rows": rows, "count": len(rows)})

    uploaded = request.FILES.get("file") or request.FILES.get("excel")
    if uploaded is None:
        return fail("No file was uploaded.")

    upload = ExcelLeaveUpload.objects.create(
        file=uploaded,
        original_name=getattr(uploaded, "name", ""),
        year=as_id(request.data.get("year")) or financial_year_of(timezone.localdate()),
        uploaded_by=current_employee(request),
    )
    imported, skipped, errors = _parse_workbook(upload)
    upload.row_count = imported
    upload.discrepancy_count = upload.discrepancies.exclude(
        field__in=["employee", "file"]).count()
    upload.save(update_fields=["year", "row_count", "discrepancy_count", "updatedAt"])

    data = ExcelLeaveUploadSerializer(upload).data
    # Everything already on file is a successful repeat, not a failure.
    status = "success" if skipped and not errors else data["status"]
    return ok({"data": data, "errors": errors, "summary": {
        "status": status, "financialYear": data["financial_year"],
        "monthsImported": imported, "skippedCount": skipped,
        "discrepancyCount": upload.discrepancy_count, "errorCount": len(errors)}},
        message=f"Imported {imported} rows with {upload.discrepancy_count} discrepancies.")


def _parse_workbook(upload):
    """Returns (imported, skipped, errors)."""
    from openpyxl import load_workbook

    def problem(reason, field="employee", **row):
        ExcelLeaveDiscrepancy.objects.create(
            upload=upload, field=field, note=reason, resolved=True,
            sheet_value=str(row.get("empId") or row.get("name") or "")[:60])
        return {**row, "reason": reason}

    try:
        rows = list(load_workbook(upload.file.path, data_only=True).active.iter_rows(
            values_only=True))
    except Exception as exc:                                    # noqa: BLE001
        return 0, 0, [problem(f"Could not read the workbook: {exc}", field="file")]
    if not rows:
        return 0, 0, [problem("The sheet is empty.", field="file")]

    headers = [str(h or "").strip().lower().replace(" ", "_") for h in rows[0]]
    imported = skipped = 0
    errors = []
    for raw in rows[1:]:
        record = dict(zip(headers, raw))
        code = str(record.get("employee_code") or "").strip()
        name = str(record.get("employee_name") or "").strip()
        if not code and not name:
            continue
        month = int(_to_number(record.get("month")))
        year = int(_to_number(record.get("year")))
        where = {"empId": code, "name": name, "month": month or "", "year": year or ""}

        # A full match only: guessing by first name books leave to the wrong person.
        employee = Employee.objects.filter(employee_code=code).first() if code else \
            Employee.objects.filter(display_name__iexact=name).first()
        if employee is None:
            errors.append(problem("No employee matches this row.", **where))
            continue
        if not 1 <= month <= 12 or not 2000 <= year <= 2100:
            errors.append(problem("Month and year are required.", **where))
            continue
        if ExcelLeaveRow.objects.filter(employee=employee, year=year, month=month).exists():
            skipped += 1
            continue

        figures = {f: _to_number(record.get(f)) for f in LEDGER_FIELDS}
        ExcelLeaveRow.objects.create(
            upload=upload, employee=employee, employee_code=employee.employee_code,
            employee_name=employee.display_name or employee.full_name,
            year=year, month=month, used=figures["leave_taken"], **figures)
        imported += 1
        upload.year = year if month >= 4 else year - 1

        expected = (figures["prev_leave_balance"] + figures["paid_leave"]
                    + figures["extra_days"] - figures["leave_taken"])
        if abs(expected - figures["leave_balance"]) > 0.01:
            ExcelLeaveDiscrepancy.objects.create(
                upload=upload, employee=employee, month=month, year=year,
                field="leave_balance", sheet_value=f"{figures['leave_balance']:g}",
                system_value=f"{expected:g}",
                note="The closing balance does not add up.")
    return imported, skipped, errors


def _to_number(value):
    try:
        return float(value)
    except (TypeError, ValueError):
        return 0.0


@api_view(["PUT"])
def excel_leave_row_update(request, pk):
    if not may_see_employees(request):
        return fail("You do not have access to the leave report.", 403)
    row = ExcelLeaveRow.objects.filter(pk=pk).first()
    if row is None:
        return fail("Row not found.", 404)
    for field in LEDGER_FIELDS:
        if field in request.data:
            setattr(row, field, _to_number(request.data[field]))
    row.is_edited = True
    row.save()
    data = ExcelLeaveRowSerializer(row).data
    return ok({"row": data, "data": data}, message="Row updated successfully.")


@api_view(["GET"])
def excel_leave_uploads(request):
    if not may_see_employees(request):
        return fail("You do not have access to the leave report.", 403)
    rows = ExcelLeaveUploadSerializer(ExcelLeaveUpload.objects.all(), many=True).data
    return ok({"data": rows, "rows": rows, "count": len(rows)})


@api_view(["GET"])
def excel_leave_discrepancies(request):
    if not may_see_employees(request):
        return fail("You do not have access to the leave report.", 403)
    # Rows that matched nobody are shown on the upload screen, not here.
    queryset = ExcelLeaveDiscrepancy.objects.select_related("employee", "upload").exclude(
        field__in=["employee", "file"])
    if as_id(request.query_params.get("upload_id")):
        queryset = queryset.filter(upload_id=as_id(request.query_params["upload_id"]))
    if request.query_params.get("resolved") in ("true", "false"):
        queryset = queryset.filter(resolved=request.query_params["resolved"] == "true")
    rows = ExcelLeaveDiscrepancySerializer(queryset, many=True).data
    return ok({"data": rows, "rows": rows, "count": len(rows)})


@api_view(["PUT"])
def resolve_discrepancy(request, pk):
    """Mark a flagged difference as reviewed. The figures stay as imported."""
    if not may_see_employees(request):
        return fail("You do not have access to the leave report.", 403)
    discrepancy = ExcelLeaveDiscrepancy.objects.filter(pk=pk).first()
    if discrepancy is None:
        return fail("Discrepancy not found.", 404)
    discrepancy.resolved = True
    discrepancy.resolved_at = timezone.now()
    discrepancy.save(update_fields=["resolved", "resolved_at", "updatedAt"])
    return ok({"discrepancy": ExcelLeaveDiscrepancySerializer(discrepancy).data},
              message="Discrepancy resolved.")


@api_view(["GET", "PUT"])
def leave_balance(request):
    """`/leave-balance` serves both the list and the update."""
    if request.method == "PUT":
        return update_leave_balance(request._request)
    return LeaveBalanceListView.as_view()(request._request)


@api_view(["GET"])
def leave_calendar(request):
    """Month view: approved leave per day, who is on notice, whose birthday.

    `LeaveCalendar.js` indexes `data.leavesByDate[dateStr]` and iterates
    `data.noticePeriod` without guarding either, so both keys are always
    present.
    """
    from calendar import monthrange

    from accounts.models import Employee

    try:
        year = int(request.query_params.get("year") or timezone.localdate().year)
        month = int(request.query_params.get("month") or timezone.localdate().month)
    except (TypeError, ValueError):
        return fail("A valid month and year are required.")
    if not 1 <= month <= 12:
        return fail("A valid month is required.")

    days_in_month = monthrange(year, month)[1]
    first = date_cls(year, month, 1)
    last = date_cls(year, month, days_in_month)

    leaves_by_date = {}
    day_rows = LeaveDate.objects.filter(
        date__gte=first, date__lte=last, leave__is_deleted=False
    ).select_related("leave__employee")

    for day in day_rows:
        employee = day.leave.employee
        kind = day.approved_leave_type or day.requested_leave_type
        status = "sandwich" if day.leave.is_sandwich else day.leave.leave_status
        leaves_by_date.setdefault(day.date.isoformat(), []).append({
            "id": day.id,
            "name": employee.display_name or employee.full_name,
            "leave": kind,
            "status": status,
        })

    notice = [
        {"id": e.id, "name": e.display_name or e.full_name,
         "start": e.notice_period_start_date.isoformat(),
         "end": e.notice_period_end_date.isoformat() if e.notice_period_end_date else None}
        for e in Employee.objects.filter(is_deleted=False,
                                         notice_period_start_date__isnull=False)
    ]

    birthdays = {}
    for employee in Employee.objects.filter(is_deleted=False, is_active=True,
                                            date_of_birth__month=month):
        born = employee.date_of_birth
        if born.day > days_in_month:
            continue
        key = date_cls(year, month, born.day).isoformat()
        birthdays.setdefault(key, []).append({
            "id": employee.id,
            "name": employee.display_name or employee.full_name,
        })

    return ok({"data": {"leavesByDate": leaves_by_date, "noticePeriod": notice,
                        "birthdays": birthdays}})
