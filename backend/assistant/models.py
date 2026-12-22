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
