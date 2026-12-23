"""Credentials, announcements, incidents, handover, notifications, feedback,
party menu and the action log.

Paths here are the least conventional in the whole API (`/create-credential/`,
`/get_handover_emp_list/{id}`, `/publicPopupAnnouncementUpdate/`), so each one
is written out rather than routed generically.
"""

from django.db.models import Q
from rest_framework.decorators import api_view

from accounts.models import Employee
from core.crud import ids_from, list_view
from core.envelope import fail, ok
from core.params import as_id
from core.permissions import is_admin, may_see_employees, may_see_incidents
from core.views import filter_date_range, sort_params

from .models import (
    CredentialFile,
    ActionLog,
    Announcement,
    AnnouncementRead,
    Credential,
    CredentialPin,
    CredentialShare,
    Feedback,
    Handover,
    HandoverFile,
    Incident,
    Notification,
    Party,
    PartyItem,
    PartyOrder,
    PushSubscription,
)
from .serializers import (
    CredentialShareRowSerializer,
    ActionLogSerializer,
    AnnouncementSerializer,
    CredentialSerializer,
    FeedbackSerializer,
    HandoverFileSerializer,
    HandoverSerializer,
    IncidentSerializer,
    NotificationSerializer,
    PartyOrderSerializer,
    PartySerializer,
)


def me(request):
    return getattr(request.user, "employee", None)


# --------------------------------------------------------------------------
# credentials
# --------------------------------------------------------------------------

@api_view(["GET"])
def get_credentials(request):
    """"Your Credentials": the ones this employee owns.

    The screen sends `id` as the employee whose vault it is showing and
    renders the rows straight into that tab, so this must not return anyone
    else's. Credentials shared *with* you come from
    `/shared-credential-list` instead.
    """
    viewer = me(request)
    if viewer is None:
        return ok({"rows": [], "count": 0})

    raw = str(request.query_params.get("id") or "").strip()
    owner_id = int(raw) if raw.isdigit() else viewer.id
    # Asking for someone else's vault is only ever the admin screen picking
    # an employee; without people access you get your own, never theirs.
    if owner_id != viewer.id and not may_see_employees(request):
        owner_id = viewer.id

    queryset = (Credential.objects
                .filter(is_deleted=False, owner_id=owner_id)
                .select_related("owner", "project")
                .prefetch_related("shares__employee", "pins", "files"))

    if request.query_params.get("project_id"):
        queryset = queryset.filter(project_id=request.query_params["project_id"])
    term = (request.query_params.get("q") or "").strip()
    if term:
        queryset = queryset.filter(Q(title__icontains=term) | Q(url__icontains=term)
                                   | Q(host__icontains=term))

    rows = CredentialSerializer(queryset, many=True,
                                context={"employee": viewer, "request": request}).data
    return ok({"rows": rows, "count": len(rows)})


@api_view(["POST"])
def create_credential(request):
    """The modal posts multipart: every form field JSON-encoded in `text`,
    plus `credential_file` attachments."""
    viewer = me(request)
    credential = Credential.objects.create(
        title=(request.data.get("title") or "").strip() or "Untitled",
        type=(request.data.get("type") or "other").strip() or "other",
        text=request.data.get("text") or "{}",
        url=request.data.get("url") or "",
        host=request.data.get("host") or "",
        owner=_owner_for(request, viewer),
        project=_project_for(request),
    )
    _save_files(request, credential)
    _log(request, "create", "credential", credential.id)
    return ok({"credential": CredentialSerializer(
        credential, context={"employee": viewer, "request": request}).data},
        message="Credential added successfully.")


def _owner_for(request, viewer):
    """Only the admin screen names an employee; everyone else owns their own."""
    raw = str(request.data.get("employee_id") or "").strip()
    if raw.isdigit() and may_see_employees(request):
        return Employee.objects.filter(pk=int(raw)).first() or viewer
    return viewer


def _project_for(request):
    raw = str(request.data.get("project_id") or "").strip()
    if not raw.isdigit():
        return None
    from projects.models import Project
    return Project.objects.filter(pk=int(raw)).first()


def _save_files(request, credential):
    for uploaded in request.FILES.getlist("credential_file"):
        CredentialFile.objects.create(credential=credential, file=uploaded)

    # The edit form sends back the attachments it kept; anything it dropped
    # arrives in `deletedFiles`.
    dropped = request.data.get("deletedFiles")
    if not dropped:
        return
    if isinstance(dropped, str):
        names = [n.strip() for n in dropped.split(",") if n.strip()]
    else:
        names = [str(n).strip() for n in dropped]
    for row in credential.files.filter(is_deleted=False):
        if any(row.file.name.endswith(n.split("/")[-1]) for n in names):
            row.is_deleted = True
            row.save(update_fields=["is_deleted", "updatedAt"])


@api_view(["PUT"])
def update_credential(request, pk):
    credential = Credential.objects.filter(pk=pk, is_deleted=False).first()
    if credential is None:
        return fail("Credential not found.", 404)
    viewer = me(request)
    if not _may_edit(credential, viewer):
        return fail("You do not have permission to edit this credential.", 403)

    for field, value in (("title", request.data.get("title")),
                         ("type", request.data.get("type")),
                         ("text", request.data.get("text")),
                         ("url", request.data.get("url")),
                         ("host", request.data.get("host"))):
        if value is not None:
            setattr(credential, field, value)
    if request.data.get("project_id") is not None:
        credential.project = _project_for(request)
    credential.save()
    _save_files(request, credential)
    _log(request, "update", "credential", credential.id)
    return ok({"credential": CredentialSerializer(
        credential, context={"employee": viewer, "request": request}).data},
        message="Credential updated successfully.")


@api_view(["DELETE"])
def delete_credential(request):
    credential = Credential.objects.filter(pk=as_id(request.data.get("id"))).first()
    if credential is None:
        return fail("Credential not found.", 404)
    if not _may_edit(credential, me(request)):
        return fail("You do not have permission to delete this credential.", 403)
    credential.is_deleted = True
    credential.save(update_fields=["is_deleted", "updatedAt"])
    _log(request, "delete", "credential", credential.id)
    # `deleteAction` matches rows by id, so this has to be the id itself,
    # not the record — the list splices the row out with it.
    return ok({"credential": credential.id}, message="Credential deleted successfully.")


def _may_edit(credential, employee):
    if employee is None:
        return False
    if credential.owner_id == employee.id:
        return True
    return credential.shares.filter(employee=employee, can_edit=True).exists()


@api_view(["POST"])
def share_credential(request):
    """The dialog sends `credential_id` and `share_credential_employee_id`,
    a list of the employees that should have access."""
    credential = Credential.objects.filter(
        pk=as_id(request.data.get("credential_id")), is_deleted=False).first()
    if credential is None:
        return fail("Credential not found.", 404)

    viewer = me(request)
    if not _may_edit(credential, viewer):
        return fail("You do not have permission to share this credential.", 403)

    raw = request.data.get("share_credential_employee_id") or request.data.get("employee_ids") or []
    if not isinstance(raw, (list, tuple)):
        raw = [raw]
    can_edit = bool(request.data.get("can_edit"))

    for employee_id in [i for i in raw if str(i).strip().isdigit()]:
        # Sharing a credential with its own owner would show it in both tabs.
        if int(employee_id) == (credential.owner_id or -1):
            continue
        CredentialShare.objects.update_or_create(
            credential=credential, employee_id=int(employee_id),
            defaults={"can_edit": can_edit})

    return ok({"credential": CredentialSerializer(
        credential, context={"employee": viewer, "request": request}).data},
        message="Credential shared successfully.")


@api_view(["POST"])
def remove_credential_access(request, pk):
    """`pk` is the share row's own id — that is what the chip deletes with."""
    share = CredentialShare.objects.filter(pk=pk).select_related("credential").first()
    if share is None:
        return fail("That employee does not have access.", 404)
    if not _may_edit(share.credential, me(request)):
        return fail("You do not have permission to change this credential.", 403)
    credential = share.credential
    share.delete()
    # The dialog refreshes the row from this, so it needs the record back.
    return ok({"credential": CredentialSerializer(
        credential, context={"employee": me(request), "request": request}).data},
        message="Access removed successfully.")


@api_view(["GET"])
def shared_credential_list(request):
    """"Shared Credentials": what other people have shared with this viewer.

    Rows are the share records, each wrapping its credential — the tab reads
    `row.credential.title` and tells the shape apart by `row.shared`.
    """
    employee = me(request)
    if employee is None:
        return ok({"rows": [], "count": 0})

    queryset = (CredentialShare.objects
                .filter(employee=employee, credential__is_deleted=False)
                .select_related("credential__owner", "credential__project", "employee")
                .prefetch_related("credential__shares__employee", "credential__pins",
                                  "credential__files"))

    term = (request.query_params.get("q") or "").strip()
    if term:
        queryset = queryset.filter(Q(credential__title__icontains=term)
                                   | Q(credential__url__icontains=term)
                                   | Q(credential__host__icontains=term))

    rows = CredentialShareRowSerializer(
        queryset, many=True, context={"employee": employee, "request": request}).data
    return ok({"rows": rows, "count": len(rows)})


@api_view(["PUT"])
def pin_credential(request):
    """Toggle this viewer's pin. Pins are per employee, so two people can pin
    different credentials without affecting each other."""
    employee = me(request)
    if employee is None:
        return fail("Only an employee can pin a credential.", 403)

    credential = Credential.objects.filter(pk=request.data.get("id"), is_deleted=False).first()
    if credential is None:
        return fail("Credential not found.", 404)

    # The client sends the state it wants, not a toggle, so honour it — a
    # stale view of the pin would otherwise flip the wrong way.
    wanted = request.data.get("pinned")
    pin = CredentialPin.objects.filter(credential=credential, employee=employee).first()
    if wanted is None:
        wanted = pin is None
    wanted = wanted in (True, "true", "True", 1, "1")

    if wanted and pin is None:
        CredentialPin.objects.create(credential=credential, employee=employee)
    elif not wanted and pin is not None:
        pin.delete()
    return ok({"is_pinned": wanted, "pinned": wanted},
              message="Credential pinned." if wanted else "Credential unpinned.")


@api_view(["PUT"])
def pin_credential_sharing(request):
    """The shared tab pins by the **share's** id, not the credential's."""
    employee = me(request)
    if employee is None:
        return fail("Only an employee can pin a credential.", 403)

    share = CredentialShare.objects.filter(
        pk=request.data.get("id"), employee=employee).select_related("credential").first()
    if share is None:
        return fail("Credential not found.", 404)

    wanted = request.data.get("pinned")
    pin = CredentialPin.objects.filter(credential=share.credential, employee=employee).first()
    if wanted is None:
        wanted = pin is None
    wanted = wanted in (True, "true", "True", 1, "1")

    if wanted and pin is None:
        CredentialPin.objects.create(credential=share.credential, employee=employee)
    elif not wanted and pin is not None:
        pin.delete()
    return ok({"is_pinned": wanted, "pinned": wanted},
              message="Credential pinned." if wanted else "Credential unpinned.")


# --------------------------------------------------------------------------
# announcements
# --------------------------------------------------------------------------

def _announcements(**extra):
    return Announcement.objects.filter(is_deleted=False, **extra)


@api_view(["GET"])
def public_announcement_list(request):
    queryset = _announcements(is_public=True)
    if request.query_params.get("active") == "true":
        queryset = queryset.filter(active=True)
    term = (request.query_params.get("q") or "").strip()
    if term:
        queryset = queryset.filter(Q(title__icontains=term) | Q(description__icontains=term))
    rows = AnnouncementSerializer(queryset, many=True).data
    return ok({"rows": rows, "count": len(rows)})


@api_view(["GET"])
def popup_announcement_list(request):
    """Popups this viewer has not dismissed yet."""
    employee = me(request)
    queryset = _announcements(is_public=True, is_popup=True, active=True)
    if employee is not None:
        queryset = queryset.exclude(reads__employee=employee)
    rows = AnnouncementSerializer(queryset, many=True).data
    return ok({"rows": rows, "count": len(rows)})


@api_view(["PUT"])
def popup_announcement_update(request):
    """Mark a popup as seen, so it stops interrupting."""
    employee = me(request)
    announcement = _announcements().filter(pk=request.data.get("id")).first()
    if announcement is None:
        return fail("Announcement not found.", 404)
    if employee is not None:
        AnnouncementRead.objects.get_or_create(announcement=announcement, employee=employee)
    return ok(message="Announcement acknowledged.")


@api_view(["POST", "DELETE"])
def announcement_collection(request):
    if request.method == "DELETE":
        # Announcements are company-wide, so only HR removes one.
        if not may_see_employees(request):
            return fail("You do not have permission to delete an announcement.", 403)
        ids = ids_from(request)
        if not _announcements().filter(pk__in=ids).update(is_deleted=True):
            return fail("Announcement not found.", 404)
        return ok({"deleted_id": ids}, message="Announcement deleted successfully.")

    if not may_see_employees(request):
        return fail("You do not have permission to post an announcement.", 403)
    serializer = AnnouncementSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    announcement = serializer.save(created_by=me(request))
    return ok({"announcement": AnnouncementSerializer(announcement).data},
              message="Announcement added successfully.")


@api_view(["PUT"])
def announcement_detail(request, pk):
    announcement = _announcements().filter(pk=pk).first()
    if announcement is None:
        return fail("Announcement not found.", 404)
    if not may_see_employees(request):
        return fail("You do not have permission to edit an announcement.", 403)
    serializer = AnnouncementSerializer(announcement, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return ok({"announcement": serializer.data}, message="Announcement updated successfully.")


@api_view(["PUT"])
def read_announcement(request):
    employee = me(request)
    announcement = _announcements().filter(pk=request.data.get("id")).first()
    if announcement is None:
        return fail("Announcement not found.", 404)
    if employee is not None:
        AnnouncementRead.objects.get_or_create(announcement=announcement, employee=employee)
    return ok(message="Marked as read.")


@api_view(["GET"])
def all_announcements(request):
    """The header's notification dialog.

    It reads `data.announcement.length` without guarding the key, so the
    array must always be present even when empty.
    """
    employee = me(request)
    queryset = _announcements()
    read_ids = set()
    if employee is not None:
        read_ids = set(AnnouncementRead.objects.filter(employee=employee).values_list(
            "announcement_id", flat=True))

    rows = []
    for row, obj in zip(AnnouncementSerializer(queryset, many=True).data, queryset):
        rows.append({**row, "is_read": obj.id in read_ids})
    return ok({"announcement": rows, "rows": rows, "count": len(rows)})


# --------------------------------------------------------------------------
# incidents
# --------------------------------------------------------------------------

_incident_rows = list_view(Incident, IncidentSerializer,
                           search=["details", "category", "action_taken"],
                           sort=["date_of_incident", "severity", "status", "createdAt"],
                           base_filter={"is_deleted": False},
                           filters={"employee_id": "employee_id", "status": "status",
                                    "severity": "severity", "date": "date_of_incident",
                                    "added_by": "added_by_id",
                                    "category": lambda value: Q(category__in=value.split(","))})


def incident_list(request):
    """The screen reads the rows from `data`; other callers use `rows`."""
    response = _incident_rows(request)
    if "rows" in (response.data or {}):
        response.data["data"] = response.data["rows"]
    return response


def _incident_data(request):
    """The form posts `Category` and `Severity`; the model uses lower case."""
    data = {k: request.data[k] for k in request.data
            if k in ("employee_id", "date_of_incident", "details", "action_taken",
                     "category", "severity", "status")}
    for name in ("Category", "Severity"):
        if request.data.get(name):
            data[name.lower()] = request.data[name]
    return data


@api_view(["POST"])
def create_incident(request):
    serializer = IncidentSerializer(data=_incident_data(request))
    serializer.is_valid(raise_exception=True)
    incident = serializer.save(added_by=me(request))
    return ok({"incident": IncidentSerializer(incident).data},
              message="Incident added successfully.")


@api_view(["GET"])
def incident_detail(request, pk):
    """The Incident tab of one employee: `pk` is the employee, not the incident."""
    viewer = me(request)
    if not (may_see_incidents(request) or may_see_employees(request)
            or (viewer and viewer.id == pk)):
        return fail("You do not have permission to view these incidents.", 403)
    queryset = Incident.objects.filter(employee_id=pk, is_deleted=False).select_related(
        "employee", "added_by")
    rows = IncidentSerializer(queryset, many=True).data
    return ok({"data": rows, "rows": rows, "count": len(rows)})


@api_view(["PUT"])
def update_incident(request, pk):
    incident = Incident.objects.filter(pk=pk, is_deleted=False).first()
    if incident is None:
        return fail("Incident not found.", 404)
    serializer = IncidentSerializer(incident, data=_incident_data(request), partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save(edited_by=me(request))
    return ok({"incident": serializer.data}, message="Incident updated successfully.")


@api_view(["PUT"])
def delete_incident(request, pk):
    """A PUT, not a DELETE: the client soft-deletes and records who did it."""
    incident = Incident.objects.filter(pk=pk, is_deleted=False).first()
    if incident is None:
        return fail("Incident not found.", 404)
    # An incident is a record about a person; removing one is an HR action.
    if not may_see_employees(request):
        return fail("You do not have permission to delete an incident.", 403)
    incident.is_deleted = True
    incident.deleted_by = me(request)
    incident.save(update_fields=["is_deleted", "deleted_by", "updatedAt"])
    return ok(message="Incident deleted successfully.")


@api_view(["GET"])
def incident_employees(_request):
    """Employees who have at least one incident, for the filter dropdown."""
    rows = [
        {"id": e.id, "name": e.display_name or e.full_name}
        for e in Employee.objects.filter(incidents__is_deleted=False).distinct()
    ]
    return ok({"rows": rows, "count": len(rows)})


# --------------------------------------------------------------------------
# notice-period handover
# --------------------------------------------------------------------------

def _handovers(**filters):
    return Handover.objects.filter(**filters).select_related(
        "employee", "handover_to", "project").prefetch_related("files")


def _own_handover(request, pk):
    """The handover, if the caller gives it, receives it or has people access."""
    handover = _handovers(pk=pk, is_deleted=False).first()
    viewer = me(request)
    if handover and (may_see_employees(request) or (
            viewer and viewer.id in (handover.employee_id, handover.handover_to_id))):
        return handover
    return None


def _handover_rows(request, queryset):
    rows = HandoverSerializer(queryset, many=True, context={"request": request}).data
    return ok({"data": rows, "rows": rows, "count": len(rows)})


@api_view(["GET"])
def handover_list(request):
    queryset = _handovers(is_deleted=False)
    if not may_see_employees(request):
        viewer = me(request)
        queryset = queryset.filter(Q(handover_to=viewer) | Q(employee=viewer))
    emp_id = str(request.query_params.get("emp_id") or "")
    if emp_id.isdigit():
        queryset = queryset.filter(Q(handover_to_id=emp_id) | Q(employee_id=emp_id))
    project_id = str(request.query_params.get("project_id") or "")
    if project_id.isdigit():
        queryset = queryset.filter(project_id=project_id)
    return _handover_rows(request, queryset)


@api_view(["GET"])
def handover_for_employee(request, pk):
    """What `pk` received or, with `in_notice=true`, what they hand over."""
    viewer = me(request)
    if not may_see_employees(request) and (viewer is None or viewer.id != pk):
        return fail("You do not have permission to view these handovers.", 403)
    side = "employee_id" if request.query_params.get("in_notice") == "true" else "handover_to_id"
    return _handover_rows(request, _handovers(is_deleted=False, **{side: pk}))


def _attach_handover_files(request, handover):
    for upload in request.FILES.getlist("task_files") + request.FILES.getlist("file"):
        HandoverFile.objects.create(handover=handover, file=upload, original_name=upload.name)


@api_view(["POST"])
def create_handover_notes(request, pk):
    """Two screens post here.

    The receiver answers with only `ack_by_handover_emp`, and `pk` is the
    handover. The leaver sends a project, a person and notes; `pk` is then
    their user id, so the author comes from the session instead.
    """
    if "ack_by_handover_emp" in request.data:
        handover = _own_handover(request, pk)
        answer = request.data["ack_by_handover_emp"]
        if handover is None:
            return fail("Handover not found.", 404)
        if handover.handover_to != me(request):
            return fail("Only the person receiving it can answer.", 403)
        if answer not in ("Accept", "Reject"):
            return fail("Answer with Accept or Reject.")
        handover.ack_by_handover_emp = answer
        handover.accepted, handover.rejected = answer == "Accept", answer == "Reject"
        handover.pending = False
        handover.save()
        Notification.objects.create(
            employee=handover.employee, title=f"Handover {answer.lower()}ed",
            body=f"{handover.handover_to} answered your handover.",
            link="/notice-period-handover")
        return ok({"handover": HandoverSerializer(handover).data},
                  message=f"Handover {answer.lower()}ed.")

    employee = me(request)
    if employee is None:
        return fail("Only an employee can hand over work.", 403)
    receiver = as_id(request.data.get("handover_employee_id")
                     or request.data.get("handover_to_id"))
    project = as_id(request.data.get("project_id"))
    notes = request.data.get("notes") or ""
    # Saving again for the same project and person edits the note.
    handover = _handovers(employee=employee, project_id=project, handover_to_id=receiver,
                          is_deleted=False).first() if receiver and project else None
    if handover is None:
        handover = Handover(employee=employee, project_id=project, handover_to_id=receiver)
    handover.title = request.data.get("title") or handover.title
    if notes not in ("", "undefined", "null"):
        handover.notes = notes
    handover.is_submit = True
    handover.save()
    _attach_handover_files(request, handover)
    return ok({"handover": HandoverSerializer(handover).data},
              message="Handover note saved successfully.")


@api_view(["PUT"])
def update_handover_notes(request, pk):
    handover = _own_handover(request, pk)
    if handover is None:
        return fail("Handover not found.", 404)

    for field in ("title", "notes", "pending", "accepted", "rejected",
                  "ack_by_handover_emp", "is_submit", "is_deleted"):
        if field in request.data:
            setattr(handover, field, request.data[field])
    if request.data.get("handover_to_id"):
        handover.handover_to_id = request.data["handover_to_id"]
    # Accepting or rejecting ends the pending state; they are mutually exclusive.
    if handover.accepted or handover.rejected:
        handover.pending = False
    handover.save()
    return ok({"handover": HandoverSerializer(handover).data},
              message="Handover updated successfully.")


@api_view(["PUT"])
def upload_handover_file(request, pk):
    handover = _own_handover(request, pk)
    if handover is None:
        return fail("Handover not found.", 404)
    if not request.FILES:
        return fail("No file was uploaded.")
    _attach_handover_files(request, handover)
    return ok({"files": HandoverFileSerializer(handover.files.all(), many=True).data},
              message="File uploaded successfully.")


@api_view(["PUT"])
def delete_handover_file(request, pk):
    """`pk` is the handover; the body gives the file's place in its list."""
    handover = _own_handover(request, pk)
    index = request.data.get("delete_file_path")
    files = list(handover.files.all()) if handover else []
    if not isinstance(index, int) or not 0 <= index < len(files):
        return fail("File not found.", 404)
    files[index].delete()
    return ok(message="File deleted successfully.")


# --------------------------------------------------------------------------
# notifications
# --------------------------------------------------------------------------

@api_view(["GET", "DELETE"])
def notification_list(request):
    employee = me(request)
    if employee is None:
        return ok({"all_notification": {"rows": [], "count": 0},
                   "unread_notification": 0,
                   "rows": [], "count": 0, "unread": 0})

    if request.method == "DELETE":
        Notification.objects.filter(employee=employee).update(is_deleted=True)
        return ok(message="Notifications cleared.")

    queryset = Notification.objects.filter(employee=employee, is_deleted=False)
    rows = NotificationSerializer(queryset, many=True).data
    unread = queryset.filter(is_read=False).count()
    # The bell reads `data.all_notification.rows` for the panel and
    # `data.unread_notification` for its badge.
    return ok({"all_notification": {"rows": rows, "count": len(rows)},
               "unread_notification": unread,
               "rows": rows, "count": len(rows), "unread": unread})


@api_view(["DELETE"])
def delete_notification(request):
    ids = ids_from(request)
    if not Notification.objects.filter(pk__in=ids, employee=me(request),
                                       is_deleted=False).update(is_deleted=True):
        return fail("Notification not found.", 404)
    return ok({"deleted_id": ids}, message="Notification deleted successfully.")


@api_view(["POST"])
def employee_push_subscription(request, employee_id):
    """Store a browser push endpoint.

    The client posts the whole `PushSubscription` object from the Push API, so
    the keys arrive nested under `keys`.
    """
    subscription = request.data.get("subscription") or request.data
    endpoint = subscription.get("endpoint")
    if not endpoint:
        return fail("A push endpoint is required.")

    keys = subscription.get("keys") or {}
    PushSubscription.objects.update_or_create(
        endpoint=endpoint,
        defaults={"employee_id": employee_id,
                  "p256dh": keys.get("p256dh", ""),
                  "auth": keys.get("auth", "")},
    )
    return ok(message="Push notifications enabled.")


@api_view(["POST"])
def send_notification_to_employee(request):
    """Create in-app notifications, and push them where a subscription exists.

    Push delivery is best-effort: a dead endpoint is removed rather than
    failing the request, because the in-app notification has already landed.
    """
    employee_ids = request.data.get("employee_ids") or []
    # The technical-employees table sends the whole row, wrapped in a list.
    sent = request.data.get("employee_id") or []
    for one in sent if isinstance(sent, list) else [sent]:
        employee_ids = [*employee_ids, one.get("id") if isinstance(one, dict) else one]
    employee_ids = list(Employee.objects.filter(
        pk__in=[i for i in employee_ids if str(i).isdigit()]).values_list("pk", flat=True))
    if not employee_ids:
        return fail("Employee not found.", 404)
    title = request.data.get("title") or "Reminder"
    body = request.data.get("body") or request.data.get("message") \
        or "Please punch in to your current project."
    link = request.data.get("link") or ""

    created = [
        Notification.objects.create(employee_id=employee_id, title=title, body=body, link=link)
        for employee_id in employee_ids
    ]
    _push(employee_ids, title, body, link)
    return ok({"count": len(created)}, message="Notification sent.")


def _push(employee_ids, title, body, link):
    from django.conf import settings

    if not settings.VAPID_PRIVATE_KEY:
        return
    try:
        from pywebpush import WebPushException, webpush
    except ImportError:
        return

    import json

    payload = json.dumps({"title": title, "body": body, "link": link})
    for subscription in PushSubscription.objects.filter(employee_id__in=employee_ids):
        try:
            webpush(
                subscription_info={
                    "endpoint": subscription.endpoint,
                    "keys": {"p256dh": subscription.p256dh, "auth": subscription.auth},
                },
                data=payload,
                vapid_private_key=settings.VAPID_PRIVATE_KEY,
                vapid_claims={"sub": f"mailto:{settings.VAPID_CLAIM_EMAIL}"},
            )
        except WebPushException:
            # 404/410 means the browser dropped it; stop trying that endpoint.
            subscription.delete()


# --------------------------------------------------------------------------
# feedback and bug reports
# --------------------------------------------------------------------------

@api_view(["POST"])
def create_feedback(request):
    # The dialog sends four separate prompts, and omits `employee_id`
    # entirely when the author ticked "anonymous" — so the absence of that
    # key is the signal, not a flag.
    anonymous = "employee_id" not in request.data
    author = None if anonymous else me(request)

    feedback = Feedback.objects.create(
        employee=author,
        general_feedback=request.data.get("general_feedback") or "",
        wild_zone_idea=request.data.get("wild_zone_idea") or "",
        improvements_osis=request.data.get("improvements_osis") or "",
        shoutout=request.data.get("shoutout") or "",
        body=request.data.get("body") or request.data.get("feedback")
        or request.data.get("general_feedback") or "",
        rating=request.data.get("rating") or None,
        kind=request.data.get("kind") or "feedback",
    )
    return ok({"feedback": FeedbackSerializer(feedback).data},
              message="Thanks for the feedback.")


@api_view(["POST"])
def send_bug_or_suggestion(request):
    # The suggestion box posts a single field named `text`.
    body = (request.data.get("text") or request.data.get("description")
            or request.data.get("body") or "")
    if not str(body).strip():
        return fail("Please write something first.")

    feedback = Feedback.objects.create(
        employee=me(request),
        body=body,
        general_feedback=body,
        kind=request.data.get("type") or "bug",
    )
    return ok({"feedback": FeedbackSerializer(feedback).data},
              message="Thanks — this has been logged.")


@api_view(["GET"])
def get_feedback(_request):
    rows = FeedbackSerializer(Feedback.objects.select_related("employee"), many=True).data
    # The screen reads `data.feedback.rows` and then `data.feedback.count`
    # with no guard on the second, so the nested object must always be there.
    return ok({"feedback": {"rows": rows, "count": len(rows)},
               "rows": rows, "count": len(rows)})


@api_view(["GET"])
def get_feedback_count(_request):
    return ok({"count": Feedback.objects.filter(is_read=False).count()})


@api_view(["POST"])
def read_feedback(request):
    # Opening the screen marks everything read; it sends no id.
    ids = ids_from(request)
    unread = Feedback.objects.filter(is_read=False)
    (unread.filter(pk__in=ids) if ids else unread).update(is_read=True)
    return ok(message="Marked as read.")


# --------------------------------------------------------------------------
# party menu
# --------------------------------------------------------------------------

def may_close_party(request, party):
    employee = me(request)
    return is_admin(request) or (employee is not None and party.created_by_id == employee.id)


@api_view(["GET"])
def find_party(request):
    """The party currently taking orders, if any."""
    party = Party.objects.filter(is_open=True).prefetch_related("items", "orders").first()
    if party is None:
        return ok({"party": None, "data": None, "rows": [], "count": 0})

    # `onSuccess: (data) => data.data` — the popup keeps only this, and reads
    # `item_id` off it to preselect what the viewer already chose.
    employee = me(request)
    chosen = None
    if employee is not None:
        order = party.orders.filter(employee=employee).first()
        chosen = {"id": order.id, "item_id": order.item_id,
                  "party_id": party.id} if order else None

    return ok({"party": PartySerializer(party).data,
               "data": chosen or {"item_id": None, "party_id": party.id}})


@api_view(["GET"])
def get_party(request):
    """The open party, for both the voting popup and the results screen.

    `data` holds one entry per menu item, each carrying the people who chose
    it (`employees`) and, so the results table can show who has not voted
    yet, `pending_Employees` with its odd capital E.

    The voting popup renders `data.slice(0, -1)`, so the list ends with a
    sentinel it can drop; the results table maps the whole list, which is why
    that trailing entry shows there as a blank row.
    """
    rows = PartySerializer(
        Party.objects.prefetch_related("items", "orders"), many=True).data

    party = Party.objects.filter(is_open=True).prefetch_related(
        "items", "orders__employee").first()
    if party is None:
        return ok({"title": "", "data": [], "is_close": True, "status": False,
                   "rows": rows, "count": len(rows)})

    orders = list(party.orders.select_related("employee"))
    voted_ids = {o.employee_id for o in orders if o.employee_id}
    pending = [
        {"id": e.id, "first_name": e.first_name or "",
         "last_name": e.last_name or "",
         "employee_name": e.display_name or e.full_name}
        for e in Employee.objects.filter(is_deleted=False, is_active=True)
        .exclude(id__in=voted_ids).order_by("first_name")
    ]
    pending_block = {"count": len(pending), "rows": pending}

    items = []
    for item in party.items.all():
        voters = [
            {"id": o.employee_id,
             "employee_name": (o.employee.display_name or o.employee.full_name)
             if o.employee else "Unknown",
             "item_id": item.id}
            for o in orders if o.item_id == item.id
        ]
        items.append({
            "id": item.id, "item_name": item.name, "party_id": party.id,
            "employees": voters, "count": len(voters),
        })

    # The trailing entry is where `pending_Employees` lives. The results table
    # maps that key over every item and concatenates, so only one entry may
    # carry it — the others must omit it entirely, not send an empty block.
    # This is also the entry the voting popup drops with `.slice(0, -1)`.
    items.append({"id": None, "item_name": "", "party_id": party.id,
                  "employees": [], "count": 0,
                  "pending_Employees": pending_block})

    return ok({"title": party.title, "data": items,
               "is_close": not party.is_open, "status": True,
               "can_close": may_close_party(request, party),
               "rows": rows, "count": len(rows)})


@api_view(["POST"])
def create_party(request):
    if not is_admin(request) and me(request) is None:
        return fail("Only an employee can start a vote.", 403)
    # The screens show one open party, so a second would hide the first.
    if Party.objects.filter(is_open=True).exists():
        return fail("A party poll is already open. Close it before starting another.")
    # The create form keeps its item boxes in an object keyed by row index
    # — `{0: "Punjabi thali", 1: ...}` — so iterating it directly yields the
    # keys, not the names.
    raw_items = request.data.get("items") or []
    if isinstance(raw_items, dict):
        entries = [raw_items[k] for k in sorted(raw_items, key=lambda k: str(k))]
    else:
        entries = list(raw_items)

    labels = [str((e.get("name") if isinstance(e, dict) else e) or "").strip() for e in entries]
    labels = [label for label in labels if label]
    if len({label.lower() for label in labels}) != len(labels):
        return fail("Each option must be different.")
    if len(labels) < 2:
        # With fewer there is nothing to choose between.
        return fail("Add at least two options.")

    party = Party.objects.create(
        title=request.data.get("title") or "",
        held_on=request.data.get("held_on") or None,
        created_by=me(request),
    )
    for label in labels:
        PartyItem.objects.create(party=party, name=label)
    return ok({"party": PartySerializer(party).data}, message="Party created successfully.")


@api_view(["POST"])
def response_party(request):
    employee = me(request)
    if employee is None:
        return fail("Only an employee can respond.", 403)

    party = Party.objects.filter(pk=request.data.get("party_id"), is_open=True).first()
    if party is None:
        return fail("That party is not taking responses.", 404)

    order, _ = PartyOrder.objects.update_or_create(
        party=party, employee=employee,
        defaults={"item_id": request.data.get("item_id") or None,
                  "note": request.data.get("note") or "",
                  "attending": bool(request.data.get("attending", True))},
    )
    return ok({"order": PartyOrderSerializer(order).data}, message="Response saved.")


@api_view(["POST"])
def close_party(request):
    party = Party.objects.filter(pk=request.data.get("party_id") or request.data.get("id")).first()
    if party is None:
        return fail("Party not found.", 404)
    if not may_close_party(request, party):
        return fail("Only an admin or the person who started this vote can close it.", 403)
    party.is_open = False
    party.save(update_fields=["is_open", "updatedAt"])
    return ok(message="Party closed.")


@api_view(["GET"])
def party_employee_list(_request):
    rows = [
        {"id": e.id, "name": e.display_name or e.full_name, "email": e.email}
        for e in Employee.objects.filter(is_deleted=False, is_active=True)
    ]
    return ok({"rows": rows, "count": len(rows)})


# --------------------------------------------------------------------------
# action log
# --------------------------------------------------------------------------

@api_view(["GET", "DELETE"])
def user_logs(request):
    if not is_admin(request):
        return fail("Only an admin can see the user logs.", 403)
    if request.method == "DELETE":
        ids, before = ids_from(request, "ids"), request.data.get("before")
        if ids:
            queryset = ActionLog.objects.filter(id__in=ids)
        elif before:
            queryset = ActionLog.objects.filter(createdAt__lt=before)
        else:
            return fail("Select the logs to delete.")
        deleted, _ = queryset.delete()
        return ok({"deleted": deleted}, message="Logs cleared.")

    queryset = ActionLog.objects.select_related("employee")
    if request.query_params.get("employee_id"):
        queryset = queryset.filter(employee_id=request.query_params["employee_id"])
    if request.query_params.get("entity"):
        queryset = queryset.filter(entity=request.query_params["entity"])
    params = request.query_params
    if str(params.get("user_id") or "").isdigit():
        queryset = queryset.filter(employee_id=params["user_id"])
    if params.get("action_type"):
        queryset = queryset.filter(action__icontains=params["action_type"])
    if params.get("target_type"):
        queryset = queryset.filter(entity__iexact=params["target_type"])
    if params.get("status") == "failed":
        # Only completed actions are ever written to the log.
        queryset = queryset.none()
    queryset = filter_date_range(queryset, params, "createdAt__date")
    field, descending = sort_params(params)
    column = {"updatedAt": "updatedAt", "ip_address": "ip_address", "action_type": "action",
              "target_type": "entity", "description": "detail"}.get(field)
    if column:
        queryset = queryset.order_by(f"{'-' if descending else ''}{column}", "-id")

    try:
        page = max(int(request.query_params.get("page", 0)), 0)
        limit = min(max(int(request.query_params.get("limit", 20)), 1), 1000)
    except (TypeError, ValueError):
        page, limit = 0, 20

    total = queryset.count()
    rows = ActionLogSerializer(queryset[page * limit:(page + 1) * limit], many=True).data
    # `UserLogs.js` fills its table from `all_actionLog` and its two filter
    # lists from every value in use, not only those on this page.
    def in_use(column):
        return list(ActionLog.objects.exclude(**{column: ""}).order_by(column)
                    .values_list(column, flat=True).distinct())

    return ok({"all_activities": in_use("action"), "all_types": in_use("entity"),
               "all_actionLog": {"rows": rows, "count": total},
               "rows": rows, "count": total})


def _log(request, action, entity, entity_id, detail=""):
    ActionLog.objects.create(
        employee=me(request), action=action, entity=entity,
        entity_id=str(entity_id), detail=detail,
        ip_address=request.META.get("REMOTE_ADDR"),
    )


@api_view(["GET"])
def global_search(request):
    """The header search: employees, projects and credentials in one payload."""
    term = (request.query_params.get("q") or "").strip()
    if len(term) < 2:
        return ok({"employees": [], "projects": [], "credentials": [], "count": 0})

    from projects.models import Project

    employees = [
        {"id": e.id, "name": e.display_name or e.full_name, "email": e.email,
         "image": e.image.url if e.image else None}
        for e in Employee.objects.filter(is_deleted=False).filter(
            Q(first_name__icontains=term) | Q(last_name__icontains=term)
            | Q(display_name__icontains=term) | Q(email__icontains=term)
            | Q(employee_code__icontains=term))[:10]
    ]
    projects = [
        {"id": p.id, "title": p.title}
        for p in Project.objects.filter(is_active=True, title__icontains=term)[:10]
    ]
    credentials = [
        {"id": c.id, "title": c.title}
        for c in Credential.objects.filter(is_deleted=False, is_personal=False,
                                           title__icontains=term)[:10]
    ]
    return ok({"employees": employees, "projects": projects, "credentials": credentials,
               "count": len(employees) + len(projects) + len(credentials)})


@api_view(["GET"])
def latest_release(request):
    """The newest release this viewer has not dismissed.

    `App.js` only opens the modal when both `status` and `release` are
    truthy, so returning no release simply keeps it closed.
    """
    from .models import Release, ReleaseSeen
    from .serializers import ReleaseSerializer

    employee = me(request)
    queryset = Release.objects.filter(is_active=True)
    if employee is not None:
        seen = ReleaseSeen.objects.filter(employee=employee).values_list(
            "release_id", flat=True)
        queryset = queryset.exclude(pk__in=seen)

    release = queryset.first()
    if release is None:
        return ok({"release": None})
    return ok({"release": ReleaseSerializer(release).data})


@api_view(["POST"])
def mark_release_seen(request, pk):
    from .models import Release, ReleaseSeen

    employee = me(request)
    release = Release.objects.filter(pk=pk).first()
    if release is None:
        return fail("Release not found.", 404)
    if employee is not None:
        ReleaseSeen.objects.get_or_create(release=release, employee=employee)
    return ok(message="Dismissed.")
