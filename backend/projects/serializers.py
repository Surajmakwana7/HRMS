import json

from django.core.files.storage import default_storage
from rest_framework import serializers

from accounts.models import Employee
from accounts.serializers import EmployeeBriefSerializer

from .models import (
    Board,
    Label,
    Priority,
    Project,
    ProjectEmployee,
    ProjectNote,
    Task,
    TaskAction,
    TaskAssignment,
    TaskComment,
    TaskFile,
    TimeLog,
)


def _draft_raw(text):
    """The minimum Draft.js raw state that renders a line of plain text."""
    return {
        "blocks": [{
            "key": "plain0", "text": text, "type": "unstyled", "depth": 0,
            "inlineStyleRanges": [], "entityRanges": [], "data": {},
        }],
        "entityMap": {},
    }


class PrioritySerializer(serializers.ModelSerializer):
    class Meta:
        model = Priority
        fields = "__all__"


class LabelSerializer(serializers.ModelSerializer):
    project_id = serializers.IntegerField(required=False, allow_null=True)

    class Meta:
        model = Label
        exclude = ["project"]


class ProjectBriefSerializer(serializers.ModelSerializer):
    """Nested on a membership row.

    The "My Projects" table reads `employee.project.title` and
    `employee.project.status`, so the project travels inside the row rather
    than being flattened onto it.
    """

    class Meta:
        model = Project
        fields = ["id", "title", "prefix", "status", "is_archive"]


class ProjectEmployeeSerializer(serializers.ModelSerializer):
    project_id = serializers.IntegerField()
    employee_id = serializers.IntegerField()
    project = ProjectBriefSerializer(read_only=True)
    employee = EmployeeBriefSerializer(read_only=True)
    employee_name = serializers.SerializerMethodField()
    senior_id = serializers.IntegerField(required=False, allow_null=True)
    project_title = serializers.CharField(source="project.title", read_only=True)
    is_working = serializers.SerializerMethodField()
    notes = serializers.SerializerMethodField()
    employee_notes = serializers.SerializerMethodField()

    class Meta:
        model = ProjectEmployee
        exclude = ["senior"]

    def get_notes(self, obj):
        return self.get_employee_notes(obj)

    def get_employee_notes(self, obj):
        """The name the Notes dialog reads, and null when empty — never "".

        `handleOpenNotes` opens the editor read-only whenever the value is not
        strictly null, so an empty string would lock the dialog on a project
        that has no notes yet.

        The dialog is a Draft.js editor and does `JSON.parse` on this value,
        so anything that is not already a Draft raw state is wrapped in one.
        Plain text would otherwise throw and take the screen down.
        """
        raw = (obj.notes or "").strip()
        if not raw:
            return None
        try:
            parsed = json.loads(raw)
        except ValueError:
            return json.dumps(_draft_raw(raw))
        if isinstance(parsed, dict) and "blocks" in parsed:
            return raw
        return json.dumps(_draft_raw(raw))

    def get_employee_name(self, obj):
        return obj.employee.display_name or obj.employee.full_name

    def get_is_working(self, obj):
        """True when this employee has an open session on this project.

        Derived rather than stored so the checkbox cannot disagree with the
        session that actually drives time logging.
        """
        open_ids = self.context.get("working_project_ids")
        if open_ids is None:
            from attendance.models import WorkingSession

            open_ids = set(WorkingSession.objects.filter(
                employee_id=obj.employee_id, ended_at__isnull=True
            ).values_list("project_id", flat=True))
        return obj.project_id in open_ids


class ProjectSerializer(serializers.ModelSerializer):
    owner_id = serializers.IntegerField(required=False, allow_null=True)
    created_by_id = serializers.IntegerField(required=False, allow_null=True)
    logo_url = serializers.SerializerMethodField()
    project_employee = ProjectEmployeeSerializer(source="members", many=True, read_only=True)
    employee_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        exclude = ["owner", "created_by"]

    def get_logo_url(self, obj):
        return obj.logo.url if obj.logo else None

    def get_employee_count(self, obj):
        return obj.members.filter(is_active=True).count()

    def to_representation(self, obj):
        """Add the names the All Projects table reads.

        `components/common-component/Accordion.js` reads `projectemployees`
        without a guard, prints `owner` and `created_by` as text, and compares
        `employee_id` with the viewer to decide who may manage the project.
        """
        data = super().to_representation(obj)
        data["projectemployees"] = data["project_employee"]
        data["owner"] = obj.owner_name or (obj.owner.full_name if obj.owner else "")
        data["created_by"] = obj.created_by.full_name if obj.created_by else ""
        data["employee_id"] = obj.created_by_id
        return data

    def to_internal_value(self, data):
        """Accept the project form's own names for things.

        `employee_id` is whoever is picked under "Created By", `owner` is free
        text, and `logo` is the name of a file already sent to `/upload-logo/`,
        or null when the logo was not touched.
        """
        data = data.copy()
        if data.get("employee_id"):
            data["created_by_id"] = data["employee_id"]
        if data.get("owner") is not None:
            data["owner_name"] = data["owner"]
        logo = data.get("logo")
        if logo is None or isinstance(logo, str):
            data.pop("logo", None)
        values = super().to_internal_value(data)
        if logo and isinstance(logo, str):
            path = "projects/" + logo.replace("\\", "/").rsplit("/", 1)[-1]
            if default_storage.exists(path):
                values["logo"] = path
        return values

    def validate_created_by_id(self, value):
        if value is not None and not Employee.objects.filter(pk=value).exists():
            raise serializers.ValidationError("Employee not found.")
        return value


class BoardSerializer(serializers.ModelSerializer):
    """A Kanban column.

    The board component reads `board.title`, `board.index` and
    `board.project_tasks`; `project_tasks` must always be an array, because
    `card.length` is read without a guard and undefined throws.
    """

    project_id = serializers.IntegerField()
    title = serializers.CharField(source="name")
    index = serializers.IntegerField(source="position", read_only=True)
    project_tasks = serializers.SerializerMethodField()
    # `setBoardTitle` destructures `board[0].project` for the page heading.
    project = ProjectBriefSerializer(read_only=True)

    class Meta:
        model = Board
        # `project` is redeclared above as a nested object, so it is listed
        # explicitly rather than excluded.
        fields = ["id", "project_id", "project", "title", "index", "project_tasks",
                  "is_archive", "createdAt", "updatedAt"]

    def get_project_tasks(self, obj):
        tasks = getattr(obj, "visible_tasks", None)
        if tasks is None:
            tasks = obj.tasks.filter(is_archive=False, is_deleted=False) \
                              .order_by("position", "id")
        return TaskSerializer(tasks, many=True, context=self.context).data


class TaskAssignmentSerializer(serializers.ModelSerializer):
    task_id = serializers.IntegerField()
    employee_id = serializers.IntegerField()
    employee_name = serializers.SerializerMethodField()

    class Meta:
        model = TaskAssignment
        exclude = ["employee", "task"]

    def get_employee_name(self, obj):
        return obj.employee.display_name or obj.employee.full_name


class TaskCommentSerializer(serializers.ModelSerializer):
    task_id = serializers.IntegerField()
    employee_id = serializers.IntegerField(required=False, allow_null=True)
    employee_name = serializers.SerializerMethodField()
    is_read = serializers.SerializerMethodField()

    class Meta:
        model = TaskComment
        exclude = ["employee", "task", "mentions", "read_by"]

    def get_employee_name(self, obj):
        if obj.employee is None:
            return ""
        return obj.employee.display_name or obj.employee.full_name

    def get_is_read(self, obj):
        """Read state is per viewer — the comment badge is personal."""
        employee = self.context.get("employee")
        if employee is None:
            return True
        return obj.read_by.filter(pk=employee.pk).exists()


class TaskFileSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = TaskFile
        fields = ["id", "task_id", "original_name", "file_url", "createdAt"]

    def get_file_url(self, obj):
        return obj.file.url if obj.file else None


class _IsoDateField(serializers.DateField):
    """Accepts a full ISO datetime as well as a plain date.

    The card's date picker sends `date.toISOString()`, so the value arrives as
    `2027-01-15T00:00:00.000Z` and a plain DateField rejects it.
    """

    def to_internal_value(self, value):
        if isinstance(value, str) and "T" in value:
            value = value.split("T", 1)[0]
        return super().to_internal_value(value)


class TaskSerializer(serializers.ModelSerializer):
    board_id = serializers.IntegerField()
    project_id = serializers.IntegerField(required=False)
    priority_id = serializers.IntegerField(required=False, allow_null=True)
    assigned_by_id = serializers.IntegerField(required=False, allow_null=True)

    assignments = TaskAssignmentSerializer(many=True, read_only=True)
    # The Kanban card reads these exact names, and reads `.length` on them
    # without guarding, so each is always an array.
    project_task_assignments = TaskAssignmentSerializer(source="assignments", many=True,
                                                        read_only=True)
    project_task_comments = TaskCommentSerializer(source="comments", many=True,
                                                  read_only=True)
    task_label_relations = serializers.SerializerMethodField()
    task_files_url = serializers.SerializerMethodField()
    task_priority = serializers.SerializerMethodField()
    # The card dialog colours the chip from `task_priority_id` against its own
    # hard-coded 1-4 map, so the raw id has to travel under that name too.
    task_priority_id = serializers.IntegerField(source="priority_id", required=False,
                                                allow_null=True)
    # The archive drawer renders each row as a card and labels it with
    # `items.project_board.title`, so the originating column travels with it.
    project_board = serializers.SerializerMethodField()
    files = TaskFileSerializer(many=True, read_only=True)
    tags = LabelSerializer(source="labels", many=True, read_only=True)
    comment_count = serializers.SerializerMethodField()
    priority_name = serializers.CharField(source="priority.name", read_only=True, default="")

    due_date = _IsoDateField(required=False, allow_null=True)

    class Meta:
        model = Task
        exclude = ["board", "project", "priority", "assigned_by", "labels"]

    def get_comment_count(self, obj):
        return obj.comments.count()

    def get_task_label_relations(self, obj):
        """The card reads `item.task_label.title` on each relation."""
        return [
            {"id": rel.id, "task_id": rel.task_id, "label_id": rel.label_id,
             "task_label": {"id": rel.label_id, "title": rel.label.name,
                            "colour": rel.label.colour}}
            for rel in obj.label_relations.select_related("label")
        ]

    def get_task_files_url(self, obj):
        return [
            {"id": f.id, "name": f.original_name,
             "url": f.file.url if f.file else None}
            for f in obj.files.all()
        ]

    def get_task_priority(self, obj):
        if obj.priority is None:
            return None
        return {"id": obj.priority_id, "title": obj.priority.name,
                "colour": obj.priority.colour}

    def get_project_board(self, obj):
        return {"id": obj.board_id, "title": obj.board.name}


class TaskActionSerializer(serializers.ModelSerializer):
    employee_name = serializers.SerializerMethodField()

    class Meta:
        model = TaskAction
        exclude = ["employee"]

    def get_employee_name(self, obj):
        if obj.employee is None:
            return "System"
        return obj.employee.display_name or obj.employee.full_name


class TimeLogSerializer(serializers.ModelSerializer):
    employee_id = serializers.IntegerField()
    project_id = serializers.IntegerField()
    task_id = serializers.IntegerField(required=False, allow_null=True)
    employee_name = serializers.SerializerMethodField()
    project_title = serializers.CharField(source="project.title", read_only=True)
    task_title = serializers.CharField(source="task.title", read_only=True, default="")

    class Meta:
        model = TimeLog
        exclude = ["employee", "project", "task"]

    def get_employee_name(self, obj):
        return obj.employee.display_name or obj.employee.full_name


class ProjectNoteSerializer(serializers.ModelSerializer):
    project_id = serializers.IntegerField()
    employee_id = serializers.IntegerField(required=False, allow_null=True)

    class Meta:
        model = ProjectNote
        exclude = ["project", "employee"]
