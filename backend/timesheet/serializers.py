from rest_framework import serializers

from accounts.serializers import EmployeeBriefSerializer

from .models import Timesheet, TimesheetEntry


class TimesheetEntrySerializer(serializers.ModelSerializer):
    project_title = serializers.SerializerMethodField()
    task_name = serializers.SerializerMethodField()
    hours = serializers.FloatField()

    class Meta:
        model = TimesheetEntry
        fields = ["id", "timesheet_id", "date", "task_title", "description",
                  "hours", "work_type", "project_id", "project_title",
                  "task_id", "task_name", "createdAt", "updatedAt"]

    def get_project_title(self, obj):
        return obj.project.title if obj.project_id else ""

    def get_task_name(self, obj):
        return obj.task.title if obj.task_id else ""


class TimesheetSerializer(serializers.ModelSerializer):
    employee = EmployeeBriefSerializer(read_only=True)
    period_label = serializers.CharField(read_only=True)
    total_hours = serializers.SerializerMethodField()
    entry_count = serializers.SerializerMethodField()
    days_logged = serializers.SerializerMethodField()
    # The viewer's own permissions, resolved server-side. The screen hides
    # buttons with these; the views enforce the same rules independently.
    is_mine = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    can_share = serializers.SerializerMethodField()
    can_unshare = serializers.SerializerMethodField()

    class Meta:
        model = Timesheet
        fields = ["id", "employee", "employee_id", "year", "month",
                  "period_label", "status", "note", "shared_at",
                  "total_hours", "entry_count", "days_logged",
                  "is_mine", "can_edit", "can_share", "can_unshare",
                  "createdAt", "updatedAt"]

    def _entries(self, obj):
        # `prefetch_related("entries")` in the view makes this free; without
        # it a list of twelve months would be twelve extra queries.
        return list(obj.entries.all())

    def get_total_hours(self, obj):
        return round(sum(float(e.hours) for e in self._entries(obj)), 2)

    def get_entry_count(self, obj):
        return len(self._entries(obj))

    def get_days_logged(self, obj):
        return len({e.date for e in self._entries(obj)})

    def _viewer(self):
        return self.context.get("viewer")

    def get_is_mine(self, obj):
        viewer = self._viewer()
        return bool(viewer and obj.employee_id == viewer.id)

    def get_can_edit(self, obj):
        return self.get_is_mine(obj) and obj.is_editable

    def get_can_share(self, obj):
        return self.get_can_edit(obj) and len(self._entries(obj)) > 0

    def get_can_unshare(self, obj):
        # Taking it back is the escape hatch that makes freezing safe: there
        # is no approver to ask, so the owner has to be able to reopen it.
        return self.get_is_mine(obj) and obj.status == Timesheet.SHARED
