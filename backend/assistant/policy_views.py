"""Admin endpoints for the policy library.

This is the whole ingestion engine's public face: upload a file, and the
assistant knows it. Nothing here needs a code change to add a policy, which
is the point. The admin panel will hang off these endpoints.
"""
from django.db import transaction
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import FormParser, MultiPartParser

from core.envelope import fail, ok
from core.permissions import employee_of, may_see_employees

from .ingest import ingest
from .models import PolicyDocument

MAX_BYTES = 20 * 1024 * 1024


def _summary(request, document):
    return {
        "id": document.id,
        "title": document.title,
        "version": document.version,
        "effective_from": document.effective_from,
        "is_active": document.is_active,
        "status": document.status,
        "error": document.error,
        "page_count": document.page_count,
        "section_count": document.sections.count(),
        "original_name": document.original_name,
        "file_url": request.build_absolute_uri(document.file.url) if document.file else None,
        "uploaded_by": (document.uploaded_by.display_name
                        or document.uploaded_by.full_name) if document.uploaded_by else "",
        "createdAt": document.createdAt,
        "updatedAt": document.updatedAt,
    }


@api_view(["GET"])
def policy_document_list(request):
    if not may_see_employees(request):
        return fail("You do not have access to the policy library.")
    rows = PolicyDocument.objects.filter(is_deleted=False)
    return ok({"rows": [_summary(request, row) for row in rows],
               "count": rows.count()})


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def policy_document_upload(request):
    """Upload a policy, or replace one by passing `id`.

    Replacing supersedes rather than overwrites: the old row is deactivated
    and kept, so an answer given last month can still be explained against
    the document that was live when it was given.
    """
    if not may_see_employees(request):
        return fail("You do not have access to the policy library.")

    upload = request.FILES.get("file")
    if upload is None:
        return fail("Attach the policy file.")
    if upload.size > MAX_BYTES:
        return fail("That file is larger than 20 MB.")

    title = (request.data.get("title") or "").strip()
    if not title:
        return fail("Give the policy a title, such as 'Leave Policy'.")

    with transaction.atomic():
        replaces = request.data.get("id")
        if replaces:
            (PolicyDocument.objects.filter(pk=replaces, is_deleted=False)
             .update(is_active=False))

        document = PolicyDocument.objects.create(
            title=title,
            file=upload,
            original_name=upload.name,
            version=(request.data.get("version") or "").strip(),
            effective_from=request.data.get("effective_from") or None,
            uploaded_by=employee_of(request),
        )

    count = ingest(document)
    document.refresh_from_db()
    if document.status == PolicyDocument.STATUS_FAILED:
        return fail(document.error or "That file could not be read.")
    return ok({"document": _summary(request, document), "section_count": count})


@api_view(["POST"])
def policy_document_reingest(request):
    if not may_see_employees(request):
        return fail("You do not have access to the policy library.")
    document = PolicyDocument.objects.filter(
        pk=request.query_params.get("id") or request.data.get("id"),
        is_deleted=False).first()
    if document is None:
        return fail("That policy document was not found.", 404)
    count = ingest(document)
    document.refresh_from_db()
    return ok({"document": _summary(request, document), "section_count": count})


@api_view(["POST"])
def policy_document_set_active(request):
    if not may_see_employees(request):
        return fail("You do not have access to the policy library.")
    document = PolicyDocument.objects.filter(
        pk=request.data.get("id"), is_deleted=False).first()
    if document is None:
        return fail("That policy document was not found.", 404)
    document.is_active = bool(request.data.get("is_active"))
    document.save(update_fields=["is_active", "updatedAt"])
    return ok({"document": _summary(request, document)})


@api_view(["POST"])
def policy_document_delete(request):
    if not may_see_employees(request):
        return fail("You do not have access to the policy library.")
    document = PolicyDocument.objects.filter(
        pk=request.data.get("id") or request.query_params.get("id"),
        is_deleted=False).first()
    if document is None:
        return fail("That policy document was not found.", 404)
    document.is_deleted = True
    document.is_active = False
    document.save(update_fields=["is_deleted", "is_active", "updatedAt"])
    return ok({"deleted_id": document.id})


@api_view(["GET"])
def policy_sections(request):
    """What the assistant actually sees, so HR can check a bad answer."""
    if not may_see_employees(request):
        return fail("You do not have access to the policy library.")
    document = PolicyDocument.objects.filter(
        pk=request.query_params.get("id"), is_deleted=False).first()
    if document is None:
        return fail("That policy document was not found.", 404)
    return ok({"rows": [
        {"id": s.id, "number": s.number, "heading": s.heading,
         "page": s.page, "body": s.body, "citation": s.citation}
        for s in document.sections.all()
    ], "count": document.sections.count()})
