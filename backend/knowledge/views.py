"""Knowledge transfer endpoints.

Access is the whole point of this module, so it is stated once here and then
applied everywhere: a transfer is visible to the two people on it and to
anyone with people access (HR), and to nobody else. Beyond that,

- only the **sender** may edit content, attach files, cancel or delete;
- only the **receiver** may accept, decline or complete it;
- content freezes on acceptance, so what the receiver signed for cannot be
  rewritten afterwards.

The UI hides the buttons that do not apply. That is a convenience. Every rule
above is enforced here, because the UI is not a security boundary — see
`tests/smoke_authz_sweep.py`.
"""

from django.db.models import Q
from django.utils import timezone
from rest_framework.decorators import api_view

from core.envelope import fail, ok
from core.params import as_id
from core.permissions import employee_of, may_see_employees
from workspace.models import Notification

from .models import KnowledgeTransfer, KnowledgeTransferFile
from .serializers import KnowledgeTransferFileSerializer, KnowledgeTransferSerializer

CONTENT_FIELDS = ("title", "topic", "summary", "code_explanation", "reference_links")
MAX_FILE_BYTES = 25 * 1024 * 1024


def _rows(request, queryset):
    serializer = KnowledgeTransferSerializer(
        queryset, many=True, context={"viewer": employee_of(request), "request": request})
    return serializer.data


def _one(request, transfer, message=None):
    data = KnowledgeTransferSerializer(
        transfer, context={"viewer": employee_of(request), "request": request}).data
    # Published under both keys: the table splices a row by `knowledge_transfer`,
    # the detail drawer reads the same object off the body root.
    return ok({"knowledge_transfer": data, "transfer": data}, message=message)


def _visible(request):
    """Everything the caller is allowed to see, before any filtering."""
    base = KnowledgeTransfer.objects.filter(is_deleted=False).select_related(
        "from_employee", "to_employee", "project")
    if may_see_employees(request) and request.query_params.get("scope") == "all":
        return base
    viewer = employee_of(request)
    if viewer is None:
        return base.none()
    return base.filter(Q(from_employee=viewer) | Q(to_employee=viewer))


def _get(request, pk):
    """The transfer, or a reason it is not available. Never leaks existence."""
    transfer = KnowledgeTransfer.objects.filter(pk=as_id(pk), is_deleted=False).first()
    if transfer is None:
        return None, fail("Knowledge transfer not found.", 404)
    viewer = employee_of(request)
    involved = viewer is not None and viewer.id in (transfer.from_employee_id,
                                                    transfer.to_employee_id)
    if not involved and not may_see_employees(request):
        # A 404 rather than a 403: whether a transfer exists between two other
        # people is itself not the caller's business.
        return None, fail("Knowledge transfer not found.", 404)
    return transfer, None


def _notify(employee_id, title, body):
    Notification.objects.create(employee_id=employee_id, title=title, body=body,
                                link="/knowledge-transfer")


def _name(employee):
    return employee.display_name or employee.full_name


# --------------------------------------------------------------------------
# list, create
# --------------------------------------------------------------------------

@api_view(["GET"])
def knowledge_transfer_list(request):
    """The caller's transfers, newest first.

    `direction=sent|received` splits the two tabs; `status` and `q` filter
    within one. HR may pass `scope=all` to see the whole organisation's, which
    is what makes this a record rather than a private inbox.
    """
    queryset = _visible(request)
    viewer = employee_of(request)

    direction = (request.query_params.get("direction") or "").strip()
    if direction == "sent" and viewer is not None:
        queryset = queryset.filter(from_employee=viewer)
    elif direction == "received" and viewer is not None:
        queryset = queryset.filter(to_employee=viewer)

    status_filter = (request.query_params.get("status") or "").strip()
    if status_filter:
        queryset = queryset.filter(status__in=[s for s in status_filter.split(",") if s])

    search = (request.query_params.get("q") or "").strip()
    if search:
        queryset = queryset.filter(Q(title__icontains=search)
                                   | Q(topic__icontains=search)
                                   | Q(summary__icontains=search))

    rows = _rows(request, queryset)
    return ok({"rows": rows, "count": len(rows), "knowledge_transfers": rows})


@api_view(["GET"])
def knowledge_transfer_summary(request):
    """Counts for the sidebar badge and the page's header chips."""
    viewer = employee_of(request)
    if viewer is None:
        return ok({"awaiting_me": 0, "accepted_by_me": 0, "awaiting_others": 0})
    mine = KnowledgeTransfer.objects.filter(is_deleted=False)
    return ok({
        "awaiting_me": mine.filter(to_employee=viewer,
                                   status=KnowledgeTransfer.REQUESTED).count(),
        "accepted_by_me": mine.filter(to_employee=viewer,
                                      status=KnowledgeTransfer.ACCEPTED).count(),
        "awaiting_others": mine.filter(from_employee=viewer,
                                       status=KnowledgeTransfer.REQUESTED).count(),
    })


@api_view(["POST", "DELETE"])
def knowledge_transfer_collection(request):
    """POST requests a transfer; DELETE removes one by `{id}` in the body.

    Accepts JSON or multipart — multipart lets the create dialog send the
    files in the same request as the form, which is how the UI does it.
    """
    viewer = employee_of(request)
    if viewer is None:
        return fail("Only an employee can share knowledge.", 403)

    if request.method == "DELETE":
        raw = request.data.get("id")
        ids = raw if isinstance(raw, (list, tuple)) else [raw]
        ids = [as_id(i) for i in ids]
        ids = [i for i in ids if i is not None]
        if not ids:
            return fail("Knowledge transfer not found.", 404)
        rows = list(KnowledgeTransfer.objects.filter(pk__in=ids, is_deleted=False))
        if not rows:
            return fail("Knowledge transfer not found.", 404)
        if not may_see_employees(request) \
                and any(r.from_employee_id != viewer.id for r in rows):
            return fail("You can only delete a transfer you sent.", 403)
        for row in rows:
            row.is_deleted = True
            row.save(update_fields=["is_deleted", "updatedAt"])
        deleted = [r.pk for r in rows]
        return ok({"deleted_id": deleted if isinstance(raw, (list, tuple)) else deleted[0],
                   "knowledge_transfer": deleted[0]},
                  message="Knowledge transfer deleted.")

    to_employee_id = as_id(request.data.get("to_employee_id"))
    if to_employee_id is None:
        return fail("Choose who you are sharing this with.")
    if to_employee_id == viewer.id:
        return fail("You cannot send a knowledge transfer to yourself.")

    from accounts.models import Employee

    receiver = Employee.objects.filter(pk=to_employee_id, is_deleted=False).first()
    if receiver is None:
        return fail("That employee was not found.", 404)

    title = (request.data.get("title") or "").strip()
    if not title:
        return fail("Give the transfer a title.")

    transfer = KnowledgeTransfer.objects.create(
        from_employee=viewer,
        to_employee=receiver,
        title=title,
        topic=(request.data.get("topic") or "").strip(),
        project_id=as_id(request.data.get("project_id")),
        summary=request.data.get("summary") or "",
        code_explanation=request.data.get("code_explanation") or "",
        reference_links=request.data.get("reference_links") or "",
    )

    for uploaded in request.FILES.getlist("kt_file") or request.FILES.getlist("file"):
        error = _attach(transfer, uploaded)
        if error:
            return error

    _notify(receiver.id, "Knowledge transfer requested",
            f"{_name(viewer)} wants to hand over “{transfer.title}”.")
    return _one(request, transfer, message="Knowledge transfer requested.")


# --------------------------------------------------------------------------
# one transfer
# --------------------------------------------------------------------------

@api_view(["GET", "PUT", "DELETE"])
def knowledge_transfer_detail(request, pk):
    """GET reads it; PUT edits it (sender, before acceptance); DELETE removes it."""
    transfer, error = _get(request, pk)
    if error:
        return error
    viewer = employee_of(request)
    is_sender = viewer is not None and viewer.id == transfer.from_employee_id

    if request.method == "GET":
        return _one(request, transfer)

    if request.method == "DELETE":
        if not is_sender and not may_see_employees(request):
            return fail("You can only delete a transfer you sent.", 403)
        transfer.is_deleted = True
        transfer.save(update_fields=["is_deleted", "updatedAt"])
        return ok({"deleted_id": transfer.pk, "knowledge_transfer": transfer.pk},
                  message="Knowledge transfer deleted.")

    if not is_sender:
        return fail("Only the person sharing can edit this.", 403)
    if transfer.status not in KnowledgeTransfer.EDITABLE:
        # Freezing on acceptance is the point: the receiver accepted something
        # specific, and a record that can be rewritten afterwards records
        # nothing.
        return fail("This transfer has already been accepted, so it can no longer "
                    "be edited. Cancel it and send a new one instead.")

    for field in CONTENT_FIELDS:
        if field in request.data:
            setattr(transfer, field, request.data[field] or "")
    if "project_id" in request.data:
        transfer.project_id = as_id(request.data.get("project_id"))
    if "to_employee_id" in request.data:
        new_receiver = as_id(request.data.get("to_employee_id"))
        if new_receiver == viewer.id:
            return fail("You cannot send a knowledge transfer to yourself.")
        if new_receiver is not None:
            transfer.to_employee_id = new_receiver
    if not (transfer.title or "").strip():
        return fail("Give the transfer a title.")
    transfer.save()
    return _one(request, transfer, message="Knowledge transfer updated.")


@api_view(["PUT"])
def knowledge_transfer_respond(request, pk):
    """The receiver accepts or declines. Body: `{action: "accept"|"decline", note}`."""
    transfer, error = _get(request, pk)
    if error:
        return error
    viewer = employee_of(request)
    if viewer is None or viewer.id != transfer.to_employee_id:
        return fail("Only the person receiving this can respond to it.", 403)
    if transfer.status != KnowledgeTransfer.REQUESTED:
        return fail(f"This transfer is already {transfer.get_status_display().lower()}.")

    action = (request.data.get("action") or "").strip().lower()
    if action not in ("accept", "decline"):
        return fail("Say whether you accept or decline.")

    transfer.status = (KnowledgeTransfer.ACCEPTED if action == "accept"
                       else KnowledgeTransfer.DECLINED)
    transfer.response_note = request.data.get("note") or ""
    transfer.responded_at = timezone.now()
    transfer.save()

    _notify(transfer.from_employee_id,
            f"Knowledge transfer {transfer.status}",
            f"{_name(viewer)} {transfer.status} “{transfer.title}”.")
    return _one(request, transfer,
                message=("Accepted. The material is yours to work through."
                         if action == "accept" else "Transfer declined."))


@api_view(["PUT"])
def knowledge_transfer_complete(request, pk):
    """The receiver signs off: they have the knowledge.

    Only the receiver, and only from `accepted`. A sender who could close
    their own transfer would be certifying themselves, which is the habit this
    feature exists to replace.
    """
    transfer, error = _get(request, pk)
    if error:
        return error
    viewer = employee_of(request)
    if viewer is None or viewer.id != transfer.to_employee_id:
        return fail("Only the person receiving this can mark it complete.", 403)
    if transfer.status != KnowledgeTransfer.ACCEPTED:
        return fail("Accept the transfer before marking it complete.")

    transfer.status = KnowledgeTransfer.COMPLETED
    transfer.completed_at = timezone.now()
    if request.data.get("note"):
        transfer.response_note = request.data["note"]
    transfer.save()

    _notify(transfer.from_employee_id, "Knowledge transfer completed",
            f"{_name(viewer)} confirmed the handover of “{transfer.title}”.")
    return _one(request, transfer, message="Marked complete. It is on the record.")


@api_view(["PUT"])
def knowledge_transfer_cancel(request, pk):
    """The sender withdraws a transfer that has not been completed."""
    transfer, error = _get(request, pk)
    if error:
        return error
    viewer = employee_of(request)
    if viewer is None or viewer.id != transfer.from_employee_id:
        return fail("Only the person sharing can cancel this.", 403)
    if transfer.status == KnowledgeTransfer.COMPLETED:
        return fail("A completed transfer stays on the record.")

    transfer.status = KnowledgeTransfer.CANCELLED
    transfer.save(update_fields=["status", "updatedAt"])
    _notify(transfer.to_employee_id, "Knowledge transfer cancelled",
            f"{_name(viewer)} cancelled “{transfer.title}”.")
    return _one(request, transfer, message="Knowledge transfer cancelled.")


# --------------------------------------------------------------------------
# files
# --------------------------------------------------------------------------

def _attach(transfer, uploaded):
    if uploaded.size > MAX_FILE_BYTES:
        return fail("That file is larger than 25 MB.")
    KnowledgeTransferFile.objects.create(
        transfer=transfer, file=uploaded,
        original_name=uploaded.name,
        content_type=getattr(uploaded, "content_type", "") or "",
        size=uploaded.size)
    return None


@api_view(["POST"])
def knowledge_transfer_file(request, pk):
    """Attaches a document.

    The sender may keep adding material right up until the receiver signs off —
    a handover session usually turns up one more thing worth keeping.
    """
    transfer, error = _get(request, pk)
    if error:
        return error
    viewer = employee_of(request)
    if viewer is None or viewer.id != transfer.from_employee_id:
        return fail("Only the person sharing can attach files.", 403)
    if transfer.status in (KnowledgeTransfer.COMPLETED, KnowledgeTransfer.DECLINED,
                           KnowledgeTransfer.CANCELLED):
        return fail("This transfer is closed, so files can no longer be added.")

    uploaded = request.FILES.get("file") or request.FILES.get("kt_file")
    if uploaded is None:
        return fail("No file was uploaded.")
    failure = _attach(transfer, uploaded)
    if failure:
        return failure
    return _one(request, transfer, message="File attached.")


@api_view(["DELETE"])
def knowledge_transfer_file_detail(request, pk):
    """Removes an attachment.

    Only before the receiver accepts. After that the attachment is part of
    what they agreed to, and quietly removing it would falsify the record.
    """
    record = KnowledgeTransferFile.objects.filter(pk=as_id(pk)).select_related(
        "transfer").first()
    if record is None:
        return fail("File not found.", 404)
    transfer = record.transfer
    viewer = employee_of(request)
    if viewer is None or viewer.id != transfer.from_employee_id:
        return fail("Only the person sharing can remove a file.", 403)
    if transfer.status not in KnowledgeTransfer.EDITABLE:
        return fail("This transfer has been accepted, so its files are now part of "
                    "the record and cannot be removed.")
    deleted_id = record.pk
    record.delete()
    return ok({"deleted_id": deleted_id}, message="File removed.")
