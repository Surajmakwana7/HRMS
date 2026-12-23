"""Salary slip endpoints.

Two sides, and the asymmetry is the feature: **HR publishes, the employee
reads.** An employee sees their own slips and nothing else — not a colleague's
list, not the fact that a colleague has one. HR uploads, replaces and removes
them, and can see who has opened theirs.

The file never travels over a public URL. `salary_slip_download` is the only
way to the bytes, and it checks the caller first. See `payroll/models.py` for
why that matters more here than anywhere else in this system.
"""

from django.http import FileResponse, Http404
from django.utils import timezone
from rest_framework.decorators import api_view

from core.envelope import fail, ok
from core.params import as_id
from core.permissions import employee_of, may_see_employees
from workspace.models import Notification

from .models import SalarySlip
from .serializers import SalarySlipSerializer

MAX_FILE_BYTES = 10 * 1024 * 1024
# A payslip is a document, not an executable. Anything else is a mistake or
# an attempt, and both are refused the same way.
ALLOWED_SUFFIXES = (".pdf", ".png", ".jpg", ".jpeg", ".doc", ".docx", ".xls",
                    ".xlsx", ".csv")


def _context(request):
    return {"viewer": employee_of(request), "request": request}


def _visible(request):
    base = SalarySlip.objects.filter(is_deleted=False).select_related(
        "employee", "published_by")
    if may_see_employees(request):
        return base
    viewer = employee_of(request)
    if viewer is None:
        return base.none()
    return base.filter(employee=viewer)


def _get(request, pk):
    slip = SalarySlip.objects.filter(pk=as_id(pk), is_deleted=False).select_related(
        "employee", "published_by").first()
    if slip is None:
        return None, fail("Salary slip not found.", 404)
    viewer = employee_of(request)
    mine = viewer is not None and slip.employee_id == viewer.id
    if not mine and not may_see_employees(request):
        # Not a 403: whether somebody else has a March slip is not the
        # caller's business either.
        return None, fail("Salary slip not found.", 404)
    return slip, None


def _one(request, slip, message=None):
    data = SalarySlipSerializer(slip, context=_context(request)).data
    return ok({"salary_slip": data, "slip": data}, message=message)


def _rows(request, queryset):
    return SalarySlipSerializer(queryset, many=True, context=_context(request)).data


# --------------------------------------------------------------------------
# read
# --------------------------------------------------------------------------

@api_view(["GET"])
def salary_slip_list(request):
    """Salary slips, newest month first.

    An employee gets their own. People access gets everybody's, and may
    narrow with `employee_id`; `year` filters either.
    """
    queryset = _visible(request)

    year = as_id(request.query_params.get("year"))
    if year:
        queryset = queryset.filter(year=year)

    employee_id = as_id(request.query_params.get("employee_id"))
    if employee_id and may_see_employees(request):
        queryset = queryset.filter(employee_id=employee_id)

    rows = _rows(request, queryset)
    return ok({"rows": rows, "count": len(rows), "salary_slips": rows})


@api_view(["GET"])
def salary_slip_summary(request):
    """Counts for the page's header chips, and the years that have slips."""
    queryset = _visible(request)
    viewer = employee_of(request)
    mine = queryset.filter(employee=viewer) if viewer else queryset.none()
    summary = {
        "total": queryset.count(),
        "mine": mine.count(),
        "unread": mine.filter(acknowledged_at__isnull=True).count(),
        "years": sorted({row["year"] for row in queryset.values("year")},
                        reverse=True),
        "is_hr": may_see_employees(request),
    }
    return ok({"summary": summary, **summary})


@api_view(["GET"])
def salary_slip_detail(request, pk):
    """One slip's details, without its bytes."""
    slip, error = _get(request, pk)
    if error:
        return error
    return _one(request, slip)


@api_view(["GET"])
def salary_slip_download(request, pk):
    """The slip's file, as a download.

    The only route to these bytes. Returns the file itself, not a JSON body.
    """
    slip, error = _get(request, pk)
    if error:
        return error
    try:
        handle = slip.file.open("rb")
    except (FileNotFoundError, ValueError):
        raise Http404("The file for this salary slip is missing.")
    return FileResponse(handle, as_attachment=True,
                        filename=slip.original_name or f"{slip.period_label}.pdf")


# --------------------------------------------------------------------------
# write
# --------------------------------------------------------------------------

@api_view(["POST", "DELETE"])
def salary_slip_collection(request):
    """POST publishes a slip to an employee; DELETE withdraws one.

    People access only. Multipart: `salary_slip` (the file), `employee_id`,
    `month`, `year`, and optionally `gross_pay`, `deductions`, `net_pay` and
    `note`. Publishing the same employee's same month again replaces the file
    rather than adding a second slip.
    """
    if not may_see_employees(request):
        return fail("You do not have access to publish salary slips.", 403)

    if request.method == "DELETE":
        slip, error = _get(request, request.data.get("id"))
        if error:
            return error
        slip.is_deleted = True
        slip.save(update_fields=["is_deleted", "updatedAt"])
        return ok({"deleted_id": slip.id}, message="Salary slip withdrawn.")

    employee_id = as_id(request.data.get("employee_id"))
    if not employee_id:
        return fail("Choose the employee this slip is for.", 400)

    from accounts.models import Employee

    employee = Employee.objects.filter(pk=employee_id, is_deleted=False).first()
    if employee is None:
        return fail("That employee was not found.", 400)

    month = as_id(request.data.get("month"))
    year = as_id(request.data.get("year"))
    if not month or not 1 <= month <= 12:
        return fail("Month must be between 1 and 12.", 400)
    if not year or not 2000 <= year <= 2100:
        return fail("That year does not look right.", 400)

    upload = request.FILES.get("salary_slip") or request.FILES.get("file")
    slip = SalarySlip.objects.filter(employee=employee, year=year,
                                     month=month).first()
    if upload is None and (slip is None or slip.is_deleted):
        return fail("Attach the salary slip file.", 400)

    if upload is not None:
        error = _reject_file(upload)
        if error:
            return fail(error, 400)

    # Checked before the old file is dropped below: a typo in an amount must
    # not cost the employee the slip they already have.
    amounts = {}
    for field in ("gross_pay", "deductions", "net_pay"):
        value = request.data.get(field)
        if value not in (None, ""):
            amounts[field] = _amount(value)
            if amounts[field] is None:
                return fail(f"{field.replace('_', ' ').title()} must be a number.", 400)

    if slip is None:
        slip = SalarySlip(employee=employee, year=year, month=month)
    slip.is_deleted = False

    if upload is not None:
        if slip.pk and slip.file:
            # Replacing a month: drop the old bytes rather than orphan them
            # on disk under a name nothing points at any more.
            slip.file.delete(save=False)
        slip.file = upload
        slip.original_name = upload.name[:255]
        slip.content_type = (getattr(upload, "content_type", "") or "")[:120]
        slip.size = upload.size

    for field, amount in amounts.items():
        setattr(slip, field, amount)

    slip.note = (request.data.get("note") or "").strip()
    slip.published_by = employee_of(request)
    slip.published_at = timezone.now()
    # A replaced slip is a new thing to read, so the old acknowledgement does
    # not carry over.
    slip.acknowledged_at = None
    slip.save()

    Notification.objects.create(
        employee_id=employee.id, title="Salary slip available",
        body=f"Your {slip.period_label} salary slip has been shared with you.",
        link="/salary-slips")
    return _one(request, slip, message=f"{slip.period_label} slip shared with "
                                       f"{employee.display_name or employee.full_name}.")


@api_view(["PUT"])
def salary_slip_acknowledge(request, pk):
    """Mark your own slip as received.

    Only the employee it belongs to, and only once — HR acknowledging on
    somebody's behalf would make the record worthless.
    """
    slip, error = _get(request, pk)
    if error:
        return error
    viewer = employee_of(request)
    if viewer is None or slip.employee_id != viewer.id:
        return fail("Only the employee this slip belongs to can acknowledge it.", 403)
    if slip.acknowledged_at is None:
        slip.acknowledged_at = timezone.now()
        slip.save(update_fields=["acknowledged_at", "updatedAt"])
    return _one(request, slip, message="Marked as received.")


def _amount(value):
    try:
        return round(float(str(value).replace(",", "").strip()), 2)
    except (TypeError, ValueError):
        return None


def _reject_file(upload):
    if upload.size > MAX_FILE_BYTES:
        return "That file is larger than 10 MB."
    name = (upload.name or "").lower()
    if not name.endswith(ALLOWED_SUFFIXES):
        return ("A salary slip must be a PDF, an image, or an office document.")
    return None
