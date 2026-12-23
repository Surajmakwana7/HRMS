"""Employee profile tabs.

All of these are plain per-employee lists, so they are built from the shared
CRUD factory. The one piece of real behaviour is technologies, where exactly
one skill is the primary.
"""

from rest_framework.decorators import api_view

from core.crud import collection_view, employee_scoped_view, list_view
from core.envelope import fail, ok

from .models import (
    Address,
    BankDetail,
    Document,
    Education,
    EmployeeTechnology,
    Nominee,
    Technology,
    WorkHistory,
)
from .serializers import (
    AddressSerializer,
    BankDetailSerializer,
    DocumentSerializer,
    EducationSerializer,
    EmployeeTechnologySerializer,
    NomineeSerializer,
    TechnologySerializer,
    WorkHistorySerializer,
)

ACTIVE = {"is_deleted": False}

address_list = list_view(Address, AddressSerializer, search=["address", "city"],
                         sort=["city", "createdAt"], base_filter=ACTIVE,
                         filters=["employee_id", "address_type"])
address_collection = collection_view(Address, AddressSerializer, "address")
address_detail = employee_scoped_view(Address, AddressSerializer, "address")

bank_list = list_view(BankDetail, BankDetailSerializer, search=["bank_name", "account_no"],
                      sort=["bank_name", "createdAt"], base_filter=ACTIVE,
                      filters=["employee_id"])
bank_collection = collection_view(BankDetail, BankDetailSerializer, "bankdetail")
bank_detail = employee_scoped_view(BankDetail, BankDetailSerializer, "bankdetail", list_key="bank_details")

education_list = list_view(Education, EducationSerializer, search=["degree", "institution"],
                           sort=["end_year", "createdAt"], base_filter=ACTIVE,
                           filters=["employee_id"])
education_collection = collection_view(Education, EducationSerializer, "eduction")
education_detail = employee_scoped_view(Education, EducationSerializer, "eduction")

work_list = list_view(WorkHistory, WorkHistorySerializer, search=["company_name", "job_title"],
                      sort=["from_date", "createdAt"], base_filter=ACTIVE,
                      filters=["employee_id"])
work_collection = collection_view(WorkHistory, WorkHistorySerializer, "work")
work_detail = employee_scoped_view(WorkHistory, WorkHistorySerializer, "work")

nominee_list = list_view(Nominee, NomineeSerializer, search=["name", "relation"],
                         sort=["name", "createdAt"], base_filter=ACTIVE,
                         filters=["employee_id"])
nominee_collection = collection_view(Nominee, NomineeSerializer, "nominee")
nominee_detail = employee_scoped_view(Nominee, NomineeSerializer, "nominee")

document_list = list_view(Document, DocumentSerializer, search=["document_type"],
                          sort=["document_type", "createdAt"], base_filter=ACTIVE,
                          filters=["employee_id", "document_type"])


@api_view(["POST", "DELETE"])
def document_collection(request):
    """Documents arrive as multipart, so the file has to be pulled off
    `request.FILES` rather than validated as a plain field."""
    if request.method == "DELETE":
        document = Document.objects.filter(
            pk=request.data.get("id"), is_deleted=False).first()
        if document is None:
            return fail("Document not found.", 404)
        denied = _document_guard(request, document.employee_id, document.document_type)
        if denied is not None:
            return denied
        document.is_deleted = True
        document.save(update_fields=["is_deleted", "updatedAt"])
        return ok({"deleted_id": document.id},
                  message="Document deleted successfully.")

    employee_id = request.data.get("employee_id")
    if not employee_id:
        return fail("An employee is required.")

    slot = request.data.get("document_type") or "other"
    denied = _document_guard(request, employee_id, slot)
    if denied is not None:
        return denied

    uploaded = request.FILES.get("file") or request.FILES.get("document")
    document = Document.objects.create(
        employee_id=employee_id,
        document_type=slot,
        esic_number=request.data.get("esic_number") or "",
        file=uploaded,
        original_name=getattr(uploaded, "name", "") if uploaded else "",
    )
    return ok({"document": DocumentSerializer(document).data},
              message="Document uploaded successfully.")


# The seven slots the Documents screen shows, each with its own upload card.
DOCUMENT_SLOTS = (
    "aadhar_card", "pan_card", "driving_licence_card", "esic_number",
    "passport_photo", "cheque_photo", "latest_graduation_certificate",
)


def _document_guard(request, employee_id, slot=None):
    """Return an error response if this viewer may not write this document.

    Two separate rules. Ownership: you write your own documents, or you have
    people access. The lock: once an identity slot is filled it is frozen to
    the employee, because an Aadhaar card that its holder can swap silently
    is not evidence of anything. Replacing one is an HR action.

    Free-form "other" documents are not locked -- they are attachments, not
    identity, and employees are meant to manage their own.
    """
    from core.permissions import employee_of, may_see_employees

    if may_see_employees(request):
        return None

    viewer = employee_of(request)
    if viewer is None or viewer.id != int(employee_id):
        return fail("You may only manage your own documents.", 403)

    if slot in DOCUMENT_SLOTS and Document.objects.filter(
            employee_id=employee_id, document_type=slot, is_deleted=False).exists():
        return fail(
            "That document is already on file. Ask HR to replace it.", 403)
    return None


def _document_url(request, document):
    if not document.file:
        return None
    return request.build_absolute_uri(document.file.url)


@api_view(["GET", "PUT", "DELETE"])
def document_detail(request, pk):
    """`/document/{employee id}`.

    The screen does not read a list of rows: it reads `document.<slot>_url`
    for each of its seven fixed cards, and `otherDocument` for the free-form
    ones. Deleting is a PUT naming the slot, with `id` only for an "other".
    """
    from core.permissions import employee_of, may_see_employees

    raw = str(pk).strip()
    if not raw.isdigit():
        return fail("No employee was given.", 400)

    employee_id = int(raw)
    viewer = employee_of(request)
    if not may_see_employees(request):
        if viewer is None or viewer.id != employee_id:
            return fail("You may only view your own details.", 403)

    live = Document.objects.filter(employee_id=employee_id, is_deleted=False)

    if request.method == "PUT":
        document_type = request.data.get("document_type")
        body_id = request.data.get("id")
        target = live.filter(pk=body_id).first() if body_id else \
            live.filter(document_type=document_type).order_by("-id").first()
        if target is None:
            return fail("Document not found.", 404)
        denied = _document_guard(request, employee_id, target.document_type)
        if denied is not None:
            return denied
        target.is_deleted = True
        target.save(update_fields=["is_deleted", "updatedAt"])
        return ok(message="Document deleted successfully.")

    if request.method == "DELETE":
        target = live.filter(pk=request.data.get("id")).first()
        if target is None:
            return fail("Document not found.", 404)
        denied = _document_guard(request, employee_id, target.document_type)
        if denied is not None:
            return denied
        target.is_deleted = True
        target.save(update_fields=["is_deleted", "updatedAt"])
        return ok(message="Document deleted successfully.")

    document = {}
    for slot in DOCUMENT_SLOTS:
        found = live.filter(document_type=slot).order_by("-id").first()
        document[slot] = found.file.name if found and found.file else None
        document[f"{slot}_url"] = _document_url(request, found) if found else None

    other = []
    for row in live.exclude(document_type__in=DOCUMENT_SLOTS).order_by("-id"):
        url = _document_url(request, row)
        other.append({
            "id": row.id,
            "document_name": row.original_name or (row.file.name if row.file else ""),
            "document_type": row.document_type,
            "url": url,
            "document_url": url,
        })

    return ok({"document": document, "otherDocument": other})





# --------------------------------------------------------------------------
# technologies
# --------------------------------------------------------------------------

technology_list = list_view(Technology, TechnologySerializer, search=["name"],
                            sort=["name"], ordering="name",
                            base_filter={"is_active": True})


@api_view(["GET", "POST", "PUT", "DELETE"])
def employee_technology(request):
    """An employee's skills.

    Setting `is_primary` clears the flag on their other rows, so the "primary
    technology" column always resolves to one value.
    """
    if request.method == "GET":
        employee_id = request.query_params.get("employee_id")
        queryset = EmployeeTechnology.objects.select_related("technology")
        if employee_id:
            queryset = queryset.filter(employee_id=employee_id)
        rows = EmployeeTechnologySerializer(queryset, many=True).data
        return ok({"rows": rows, "count": len(rows),
                   "technologies": rows,
                   "primary_technology": next(
                       (r["name"] for r in rows if r["is_primary"]), "")})

    if request.method == "DELETE":
        link = EmployeeTechnology.objects.filter(pk=request.data.get("id")).first()
        if link is None:
            return fail("Technology not found.", 404)
        link.delete()
        return ok(message="Technology removed successfully.")

    employee_id = request.data.get("employee_id")
    if not employee_id:
        return fail("An employee is required.")

    name = (request.data.get("name") or "").strip()
    technology_id = request.data.get("technology_id")
    if name and not technology_id:
        technology, _ = Technology.objects.get_or_create(name=name)
        technology_id = technology.id
    if not technology_id:
        return fail("A technology is required.")

    link, _ = EmployeeTechnology.objects.get_or_create(
        employee_id=employee_id, technology_id=technology_id)
    if request.data.get("is_primary"):
        EmployeeTechnology.objects.filter(employee_id=employee_id).exclude(
            pk=link.pk).update(is_primary=False)
        link.is_primary = True
        link.save(update_fields=["is_primary", "updatedAt"])

    return ok({"technology": EmployeeTechnologySerializer(link).data},
              message="Technology saved successfully.")
