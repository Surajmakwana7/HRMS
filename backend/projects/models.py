"""Projects, Kanban boards, tasks, labels, comments and time logs.

The board screen is a Kanban: a project owns ordered boards (columns), a board
owns ordered tasks, and both are reordered by drag and drop — hence the
explicit `position` fields rather than relying on insertion order.
"""

from django.db import models

from accounts.models import Employee, TimeStamped


class Project(TimeStamped):
    # Literals the client's status dropdowns send and compare against.
    # Archiving is separate: see `is_archive`.
    STATUS_CHOICES = [
        ("in-progress", "In Progress"),
        ("completed", "Completed"),
        ("completed & live", "Live"),
    ]

    title = models.CharField(max_length=200)
    prefix = models.CharField(max_length=20, blank=True, default="")
    description = models.TextField(blank=True, default="")
    notes = models.TextField(blank=True, default="")
    git_repo = models.CharField(max_length=255, blank=True, default="")
    logo = models.ImageField(upload_to="projects/", null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="in-progress")

    owner = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                              related_name="owned_projects")
    created_by = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                   related_name="created_projects")
    # The project form's Owner box is free text (often a client's name).
    owner_name = models.CharField(max_length=160, blank=True, default="")

    is_archive = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["title"]

    def __str__(self):
        return self.title


class ProjectEmployee(TimeStamped):
    """Membership, with the role the person plays on this project."""

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="members")
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="project_memberships")
    role = models.CharField(max_length=80, blank=True, default="")
    # The project lead this person reports to, used by the tree view.
    senior = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                               related_name="project_juniors")
    notes = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["employee__first_name"]
        unique_together = [("project", "employee")]


class Board(TimeStamped):
    """A Kanban column."""

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="boards")
    name = models.CharField(max_length=120)
    position = models.PositiveIntegerField(default=0)
    is_archive = models.BooleanField(default=False)

    class Meta:
        ordering = ["position", "id"]

    def __str__(self):
        return f"{self.project_id}/{self.name}"


class Priority(TimeStamped):
    name = models.CharField(max_length=60, unique=True)
    colour = models.CharField(max_length=20, blank=True, default="")
    position = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["position", "id"]
        verbose_name_plural = "priorities"

    def __str__(self):
        return self.name


class Label(TimeStamped):
    name = models.CharField(max_length=60)
    colour = models.CharField(max_length=20, blank=True, default="")
    project = models.ForeignKey(Project, null=True, blank=True, on_delete=models.CASCADE,
                                related_name="labels")

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Task(TimeStamped):
    board = models.ForeignKey(Board, on_delete=models.CASCADE, related_name="tasks")
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="tasks")
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default="")
    position = models.PositiveIntegerField(default=0)

    priority = models.ForeignKey(Priority, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="tasks")
    labels = models.ManyToManyField(Label, through="TaskLabel", related_name="tasks",
                                    blank=True)

    assigned_by = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                    related_name="assigned_tasks")
    due_date = models.DateField(null=True, blank=True)
    # Estimate in minutes; the UI shows it as hours.
    task_time = models.PositiveIntegerField(default=0)

    is_completed = models.BooleanField(default=False)
    is_archive = models.BooleanField(default=False)
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["position", "id"]

    def __str__(self):
        return self.title


class TaskLabel(TimeStamped):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name="label_relations")
    label = models.ForeignKey(Label, on_delete=models.CASCADE, related_name="task_relations")

    class Meta:
        unique_together = [("task", "label")]


class TaskAssignment(TimeStamped):
    """Who is on a task, and who is actively working it right now.

    `is_working` is what the header's "punched in without a project" warning
    checks, so at most one assignment per employee should carry it.
    """

    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name="assignments")
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="task_assignments")
    is_working = models.BooleanField(default=False)
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-assigned_at"]
        unique_together = [("task", "employee")]


class TaskComment(TimeStamped):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name="comments")
    employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="task_comments")
    body = models.TextField(blank=True, default="")
    # Employees @-mentioned in the body; they get a notification.
    mentions = models.ManyToManyField(Employee, blank=True, related_name="mentioned_in")
    read_by = models.ManyToManyField(Employee, blank=True, related_name="read_comments")

    class Meta:
        ordering = ["createdAt"]


class CommentFile(TimeStamped):
    """A file attached to a comment, not to the task itself.

    The paperclip in the comment box attaches here; the task's own Attachments
    dropzone writes `TaskFile`.
    """

    comment = models.ForeignKey(TaskComment, on_delete=models.CASCADE, related_name="files")
    file = models.FileField(upload_to="comments/")
    is_deleted = models.BooleanField(default=False)


class TaskFile(TimeStamped):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name="files")
    file = models.FileField(upload_to="tasks/")
    original_name = models.CharField(max_length=255, blank=True, default="")
    uploaded_by = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                    related_name="task_files")

    class Meta:
        ordering = ["-createdAt"]


class TaskAction(TimeStamped):
    """Audit trail for a task: moved, renamed, assigned, completed."""

    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name="actions")
    employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="task_actions")
    action = models.CharField(max_length=60)
    detail = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-createdAt"]


class TimeLog(TimeStamped):
    """Minutes an employee spent on a task.

    Written when a working session closes, and editable afterwards, which is
    why it is its own row rather than a column on the session.
    """

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="time_logs")
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="time_logs")
    task = models.ForeignKey(Task, null=True, blank=True, on_delete=models.SET_NULL,
                             related_name="time_logs")
    date = models.DateField()
    minutes = models.PositiveIntegerField(default=0)
    # Carries the punch-out work summary, which is rich text, not a label.
    note = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-date"]
        indexes = [
            models.Index(fields=["employee", "date"]),
            models.Index(fields=["project", "date"]),
        ]


class ProjectNote(TimeStamped):
    """Rich-text notes attached to a project (the Draft.js editor screen)."""

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="project_notes")
    employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="project_notes")
    title = models.CharField(max_length=200, blank=True, default="")
    body = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-createdAt"]


class ProjectCredential(TimeStamped):
    """Credentials pinned to a project, shown in the project's modal."""

    project = models.ForeignKey(Project, on_delete=models.CASCADE,
                                related_name="project_credentials")
    credential = models.ForeignKey("workspace.Credential", on_delete=models.CASCADE,
                                   related_name="projects")

    class Meta:
        unique_together = [("project", "credential")]
