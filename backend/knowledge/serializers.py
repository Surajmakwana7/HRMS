from rest_framework import serializers

from accounts.serializers import EmployeeBriefSerializer

from .models import KnowledgeTransfer, KnowledgeTransferFile


class KnowledgeTransferFileSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = KnowledgeTransferFile
        fields = ["id", "transfer_id", "original_name", "content_type", "size",
                  "file_url", "createdAt"]

    def get_file_url(self, obj):
        return obj.file.url if obj.file else None


class KnowledgeTransferSerializer(serializers.ModelSerializer):
    from_employee = EmployeeBriefSerializer(read_only=True)
    to_employee = EmployeeBriefSerializer(read_only=True)
    from_employee_id = serializers.IntegerField(read_only=True)
    to_employee_id = serializers.IntegerField()
    project_id = serializers.IntegerField(required=False, allow_null=True)
    project_title = serializers.SerializerMethodField()
    files = KnowledgeTransferFileSerializer(many=True, read_only=True)
    file_count = serializers.SerializerMethodField()
    # Which side the viewer is on. The table badges the row with it, and the
    # detail screen uses it to decide which buttons exist at all — the server
    # enforces the same thing, so the UI is a convenience, not the gate.
    direction = serializers.SerializerMethodField()
    can_respond = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()

    class Meta:
        model = KnowledgeTransfer
        exclude = ["project"]

    def get_project_title(self, obj):
        return obj.project.title if obj.project_id else ""

    def get_file_count(self, obj):
        return obj.files.count()

    def _viewer(self):
        return self.context.get("viewer")

    def get_direction(self, obj):
        viewer = self._viewer()
        if viewer is None:
            return ""
        if obj.from_employee_id == viewer.id:
            return "sent"
        if obj.to_employee_id == viewer.id:
            return "received"
        return "observed"

    def get_can_respond(self, obj):
        viewer = self._viewer()
        return bool(viewer and obj.to_employee_id == viewer.id
                    and obj.status in (KnowledgeTransfer.REQUESTED, KnowledgeTransfer.ACCEPTED))

    def get_can_edit(self, obj):
        viewer = self._viewer()
        return bool(viewer and obj.from_employee_id == viewer.id
                    and obj.status in KnowledgeTransfer.EDITABLE)
