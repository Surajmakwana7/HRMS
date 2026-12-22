"""Direct upload endpoints.

These three are fetched with raw `fetch` and `FormData` rather than through
the redux layer, so their response keys (`logoUrl`, `cv_location`) come
straight from what the calling components read.
"""

from django.core.files.storage import default_storage
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import FormParser, MultiPartParser

from core.envelope import fail, ok


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def upload_logo(request):
    """`ProjectAddandEditPopup` reads `data.logoUrl` off the response."""
    uploaded = request.FILES.get("logo") or request.FILES.get("document") \
        or request.FILES.get("file")
    if uploaded is None:
        return fail("No file was uploaded.")

    path = default_storage.save(f"projects/{uploaded.name}", uploaded)
    return ok({"logoUrl": default_storage.url(path), "path": path},
              message="Logo uploaded successfully.")


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def upload_cv(request):
    """`InterviewAddAndUpdate` reads `logoUrl` and splits `cv_location` on
    "/", so the stored path must keep its folder prefix."""
    uploaded = request.FILES.get("document") or request.FILES.get("cv")
    if uploaded is None:
        return fail("No file was uploaded.")

    path = default_storage.save(f"cv/{uploaded.name}", uploaded)
    return ok({"logoUrl": default_storage.url(path), "cv_location": path},
              message="CV uploaded successfully.")


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def document_upload(request, document_type, pk):
    """`pk` here is the **user** id, not the employee id — `Document.js`
    falls back to `user.id` when no employee is in context."""
    from accounts.models import Employee
    from employee_profile.models import Document
    from employee_profile.serializers import DocumentSerializer

    employee = Employee.objects.filter(user_id=pk).first() \
        or Employee.objects.filter(pk=pk).first()
    if employee is None:
        return fail("Employee not found.", 404)

    uploaded = request.FILES.get("document") or request.FILES.get("file")
    if uploaded is None:
        return fail("No file was uploaded.")

    from employee_profile.views import DOCUMENT_SLOTS

    # Each of the seven fixed cards holds exactly one document, so a new
    # upload supersedes whatever was in that slot. "other" documents stack.
    if document_type in DOCUMENT_SLOTS:
        Document.objects.filter(employee=employee, document_type=document_type,
                                is_deleted=False).update(is_deleted=True)

    document = Document.objects.create(
        employee=employee, document_type=document_type, file=uploaded,
        original_name=request.data.get("document_name") or uploaded.name)
    return ok({"document": DocumentSerializer(document).data},
              message="Document uploaded successfully.")
