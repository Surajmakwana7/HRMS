from rest_framework import serializers

from accounts.serializers import EmployeeBriefSerializer

from .models import (
    ActionLog,
    Announcement,
    Credential,
    CredentialShare,
    Feedback,
    Handover,
    HandoverFile,
    Incident,
    Notification,
    Party,
    PartyItem,
    PartyOrder,
    Release,
)


class CredentialSerializer(serializers.ModelSerializer):
    """The row the vault table and its modal read.

    The table reads `project.title`, `employee.first_name`, `type` and
    `url || host`; the modal does `JSON.parse(text)`. Pinning is per viewer,
    and the client reads it as `pinned`.
    """

    owner_id = serializers.IntegerField(required=False, allow_null=True, read_only=True)
    employee_id = serializers.IntegerField(source="owner_id", required=False,
                                           allow_null=True, read_only=True)
    employee = serializers.SerializerMethodField()
    project = serializers.SerializerMethodField()
    project_id = serializers.IntegerField(read_only=True)
    owner_name = serializers.SerializerMethodField()
    shared_with = serializers.SerializerMethodField()
    credential_sharings = serializers.SerializerMethodField()
    pinned = serializers.SerializerMethodField()
    is_pinned = serializers.SerializerMethodField()
    credential_file_url = serializers.SerializerMethodField()

    class Meta:
        model = Credential
        exclude = ["owner"]

    def get_employee(self, obj):
        if obj.owner is None:
            return None
        return {"id": obj.owner_id,
                "first_name": obj.owner.first_name,
                "last_name": obj.owner.last_name}

    def get_project(self, obj):
        if obj.project is None:
            return None
        return {"project_id": obj.project_id, "title": obj.project.title}

    def get_owner_name(self, obj):
        if obj.owner is None:
            return ""
        return obj.owner.display_name or obj.owner.full_name

    def _sharings(self, obj):
        return [
            {"id": share.id,
             "share_credential_employee_id": share.employee_id,
             "credential_id": share.credential_id,
             "can_edit": share.can_edit,
             "name": share.employee.display_name or share.employee.full_name,
             "employee": {"id": share.employee_id,
                          "first_name": share.employee.first_name,
                          "last_name": share.employee.last_name}}
            for share in obj.shares.select_related("employee")
        ]

    def get_shared_with(self, obj):
        return self._sharings(obj)

    def get_credential_sharings(self, obj):
        """The share dialog lists existing access from this, and removes a
        row by its own `id` — not by the employee's."""
        return self._sharings(obj)

    def _pinned(self, obj):
        employee = self.context.get("employee")
        if employee is None:
            return False
        return obj.pins.filter(employee=employee).exists()

    def get_pinned(self, obj):
        return self._pinned(obj)

    def get_is_pinned(self, obj):
        return self._pinned(obj)

    def get_credential_file_url(self, obj):
        request = self.context.get("request")
        urls = []
        for row in obj.files.filter(is_deleted=False):
            if not row.file:
                continue
            urls.append(request.build_absolute_uri(row.file.url) if request else row.file.url)
        return urls


class AnnouncementSerializer(serializers.ModelSerializer):
    created_by_id = serializers.IntegerField(required=False, allow_null=True)
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Announcement
        exclude = ["created_by"]

    def get_created_by_name(self, obj):
        if obj.created_by is None:
            return ""
        return obj.created_by.display_name or obj.created_by.full_name


class IncidentSerializer(serializers.ModelSerializer):
    employee_id = serializers.IntegerField()
    employee_name = serializers.SerializerMethodField()
    added_by_id = serializers.IntegerField(required=False, allow_null=True)
    # The names the Incident screen reads. It posts them capitalised too; the
    # views map those onto the model's fields.
    employee = EmployeeBriefSerializer(read_only=True)
    addedBy = EmployeeBriefSerializer(source="added_by", read_only=True)
    Category = serializers.CharField(source="category", read_only=True)
    Severity = serializers.CharField(source="severity", read_only=True)

    class Meta:
        model = Incident
        exclude = ["added_by", "edited_by", "deleted_by"]
        read_only_fields = ["is_deleted"]

    def get_employee_name(self, obj):
        return obj.employee.display_name or obj.employee.full_name


class HandoverFileSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = HandoverFile
        fields = ["id", "handover_id", "original_name", "file_url", "createdAt"]

    def get_file_url(self, obj):
        return obj.file.url if obj.file else None


class HandoverSerializer(serializers.ModelSerializer):
    employee = EmployeeBriefSerializer(read_only=True)
    employee_id = serializers.IntegerField()
    handover_to_id = serializers.IntegerField(required=False, allow_null=True)
    handover_to_name = serializers.SerializerMethodField()
    files = HandoverFileSerializer(many=True, read_only=True)
    # The names the three handover screens read.
    noticeEmployee = EmployeeBriefSerializer(source="employee", read_only=True)
    handoverEmployee = EmployeeBriefSerializer(source="handover_to", read_only=True)
    handover_employee_id = serializers.IntegerField(source="handover_to_id", read_only=True)
    project_id = serializers.IntegerField(read_only=True)
    project = serializers.SerializerMethodField()
    path = serializers.SerializerMethodField()
    path_url = serializers.SerializerMethodField()

    class Meta:
        model = Handover
        exclude = ["handover_to"]

    def get_project(self, obj):
        return {"id": obj.project_id, "title": obj.project.title} if obj.project else None

    def get_path(self, obj):
        return [f.file.name for f in obj.files.all()]

    def get_path_url(self, obj):
        request = self.context.get("request")
        return [request.build_absolute_uri(f.file.url) if request else f.file.url
                for f in obj.files.all()]

    def get_handover_to_name(self, obj):
        if obj.handover_to is None:
            return ""
        return obj.handover_to.display_name or obj.handover_to.full_name


class NotificationSerializer(serializers.ModelSerializer):
    employee_id = serializers.IntegerField()
    # The bell panel renders `notification.notification` as the message, and
    # reads `type` to pick its icon.
    notification = serializers.SerializerMethodField()
    type = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        exclude = ["employee"]

    def get_notification(self, obj):
        parts = [p for p in (obj.title, obj.body) if p]
        return " — ".join(parts) if parts else ""

    def get_type(self, obj):
        return getattr(obj, "kind", "") or "general"


class FeedbackSerializer(serializers.ModelSerializer):
    employee_id = serializers.IntegerField(required=False, allow_null=True)
    employee_name = serializers.SerializerMethodField()
    employee = serializers.SerializerMethodField()

    class Meta:
        model = Feedback
        exclude = []

    def get_employee_name(self, obj):
        if obj.employee is None:
            return "Anonymous"
        return obj.employee.display_name or obj.employee.full_name

    def get_employee(self, obj):
        """Either a nested author or the literal string the screen tests for.

        `ShowFeedbacks` does `data.employee === "Anonymous" ? ... : employee
        .first_name`, so an unattributed entry has to be that exact string.
        """
        if obj.employee is None:
            return "Anonymous"
        return {"id": obj.employee_id,
                "first_name": obj.employee.first_name or "",
                "last_name": obj.employee.last_name or ""}


class PartyItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = PartyItem
        fields = ["id", "party_id", "name"]


class PartyOrderSerializer(serializers.ModelSerializer):
    employee_id = serializers.IntegerField()
    employee_name = serializers.SerializerMethodField()
    item_name = serializers.CharField(source="item.name", read_only=True, default="")

    class Meta:
        model = PartyOrder
        exclude = ["employee", "item"]

    def get_employee_name(self, obj):
        return obj.employee.display_name or obj.employee.full_name


class PartySerializer(serializers.ModelSerializer):
    items = PartyItemSerializer(many=True, read_only=True)
    orders = PartyOrderSerializer(many=True, read_only=True)

    class Meta:
        model = Party
        exclude = ["created_by"]


class ActionLogSerializer(serializers.ModelSerializer):
    employee_id = serializers.IntegerField(required=False, allow_null=True)
    employee_name = serializers.SerializerMethodField()
    # The names `UserLogs.js` reads.
    user = serializers.SerializerMethodField()
    action_type = serializers.CharField(source="action", read_only=True)
    target_type = serializers.CharField(source="entity", read_only=True)
    description = serializers.CharField(source="detail", read_only=True)
    # Only completed actions are ever written to the log.
    success_status = serializers.ReadOnlyField(default="success")

    class Meta:
        model = ActionLog
        exclude = ["employee"]

    def get_user(self, obj):
        return {"username": self.get_employee_name(obj)}

    def get_employee_name(self, obj):
        if obj.employee is None:
            return "System"
        return obj.employee.display_name or obj.employee.full_name


class ReleaseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Release
        fields = ["id", "version", "title", "release_date", "features", "bug_fixes"]


class CredentialShareRowSerializer(serializers.ModelSerializer):
    """A row of the "Shared Credentials" tab.

    That tab, and the pinned tab, read the credential through a nested
    `credential` key and tell the two shapes apart by the `shared` flag, so
    this wraps rather than flattens. `id` is the **share**: pinning a shared
    credential posts the share's id, not the credential's.
    """

    shared = serializers.SerializerMethodField()
    pinned = serializers.SerializerMethodField()
    is_pinned = serializers.SerializerMethodField()
    share_credential_employee_id = serializers.IntegerField(source="employee_id", read_only=True)
    credential = serializers.SerializerMethodField()

    class Meta:
        model = CredentialShare
        fields = ["id", "shared", "pinned", "is_pinned", "can_edit",
                  "share_credential_employee_id", "credential_id", "credential"]

    def get_shared(self, _obj):
        return True

    def _pinned(self, obj):
        employee = self.context.get("employee")
        if employee is None:
            return False
        return obj.credential.pins.filter(employee=employee).exists()

    def get_pinned(self, obj):
        return self._pinned(obj)

    def get_is_pinned(self, obj):
        return self._pinned(obj)

    def get_credential(self, obj):
        return CredentialSerializer(obj.credential, context=self.context).data
