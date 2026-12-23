"""AskHR's own tables: the transcript, and the two places a conversation ends
when the assistant should not be the one answering.

Timestamps come from `accounts.TimeStamped` (`createdAt` / `updatedAt`), the
column names the rest of this codebase uses.
"""

from django.db import models

from accounts.models import Employee, TimeStamped

ROLE_USER = "user"
ROLE_ASSISTANT = "assistant"
ROLE_TOOL = "tool"
ROLE_CHOICES = [(ROLE_USER, "User"), (ROLE_ASSISTANT, "Assistant"), (ROLE_TOOL, "Tool")]


class AssistantMessage(TimeStamped):
    """One turn of one conversation.

    The employee is nulled rather than cascaded on delete: the transcript is
    what HR reviews when an answer was wrong, and it outlives the account.
    """

    conversation_id = models.CharField(max_length=64)
    employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="assistant_messages")
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default=ROLE_USER)
    content = models.TextField(blank=True, default="")
    # The tool calls the model made on this turn, as the SDK reported them.
    tool_calls = models.JSONField(default=list, blank=True)
    latency_ms = models.IntegerField(null=True, blank=True)

    class Meta:
        ordering = ["createdAt", "id"]
        indexes = [
            models.Index(fields=["conversation_id", "createdAt"]),
            models.Index(fields=["employee", "createdAt"]),
        ]

    def __str__(self):
        return f"{self.conversation_id} {self.role}"


class PolicyGap(TimeStamped):
    """A question the handbook does not answer.

    Logged instead of guessed. The backlog of these is what the next revision
    of the policy files is written from.
    """

    employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="policy_gaps")
    conversation_id = models.CharField(max_length=64, blank=True, default="")
    question = models.TextField()
    notes = models.TextField(blank=True, default="")
    is_resolved = models.BooleanField(default=False)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-createdAt"]
        indexes = [models.Index(fields=["is_resolved", "createdAt"])]

    def __str__(self):
        return self.question[:60]


class AssistantHandoff(TimeStamped):
    """A conversation routed to a person.

    Anything personal, contested, or about pay stops here — see
    `Code of Conduct §4.4`.
    """

    CATEGORY_CHOICES = [
        ("harassment", "Harassment or POSH"),
        ("grievance", "Grievance or conflict"),
        ("pay", "Pay or payroll"),
        ("performance", "Performance or discipline"),
        ("resignation", "Resignation or exit"),
        ("other", "Other"),
    ]
    STATUS_OPEN = "open"
    STATUS_CHOICES = [(STATUS_OPEN, "Open"), ("in_progress", "In progress"),
                      ("closed", "Closed")]

    employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="assistant_handoffs")
    conversation_id = models.CharField(max_length=64, blank=True, default="")
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default="other")
    reason = models.CharField(max_length=255, blank=True, default="")
    summary = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_OPEN)
    handled_by = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                   related_name="handled_assistant_handoffs")
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-createdAt"]
        indexes = [models.Index(fields=["status", "createdAt"])]

    def __str__(self):
        return f"{self.category} {self.status}"


class PolicyDocument(TimeStamped):
    """A policy file HR uploaded, and the source of everything AskHR knows.

    Replacing a policy is an upload, not a deploy. Superseded versions are
    kept but deactivated, because an answer given last month should still be
    explainable against the document that was live at the time.
    """

    STATUS_READY = "ready"
    STATUS_FAILED = "failed"
    STATUS_CHOICES = [(STATUS_READY, "Ready"), (STATUS_FAILED, "Failed")]

    title = models.CharField(max_length=160)
    file = models.FileField(upload_to="policies/")
    original_name = models.CharField(max_length=255, blank=True, default="")
    version = models.CharField(max_length=40, blank=True, default="")
    effective_from = models.DateField(null=True, blank=True)
    # Only active documents are given to the model. Deactivating is how a
    # policy is withdrawn without losing the record of it.
    is_active = models.BooleanField(default=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_READY)
    error = models.CharField(max_length=500, blank=True, default="")
    page_count = models.PositiveIntegerField(default=0)
    text = models.TextField(blank=True, default="")
    uploaded_by = models.ForeignKey("accounts.Employee", null=True, blank=True,
                                    on_delete=models.SET_NULL,
                                    related_name="uploaded_policies")
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["title", "-createdAt"]

    def __str__(self):
        return f"{self.title} {self.version}".strip()


class PolicySection(TimeStamped):
    """One citable passage: the unit an answer points at.

    `number` is the document's own numbering ("4.2"), kept verbatim so a
    citation an employee reads matches the heading they will find in the PDF.
    """

    document = models.ForeignKey(PolicyDocument, on_delete=models.CASCADE,
                                 related_name="sections")
    position = models.PositiveIntegerField(default=0)
    number = models.CharField(max_length=20, blank=True, default="")
    heading = models.CharField(max_length=300, blank=True, default="")
    body = models.TextField(blank=True, default="")
    page = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["document_id", "position"]

    def __str__(self):
        return f"{self.document.title} §{self.number}".rstrip(" §")

    @property
    def citation(self):
        return f"{self.document.title} §{self.number}" if self.number else self.document.title


class ChatAttachment(TimeStamped):
    """A file an employee dropped into the chat, held until it is filed.

    Staged rather than filed straight away because the employee says what it
    is in words ("this is my Aadhaar"), and that has to be checked against
    what is already on file before anything is written.
    """

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="chat_attachments")
    file = models.FileField(upload_to="chat/")
    original_name = models.CharField(max_length=255, blank=True, default="")
    content_type = models.CharField(max_length=120, blank=True, default="")
    size = models.PositiveIntegerField(default=0)
    filed_as = models.CharField(max_length=60, blank=True, default="")
    filed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-createdAt"]

    def __str__(self):
        return self.original_name or f"attachment {self.pk}"
