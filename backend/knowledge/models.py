"""Knowledge transfer: one employee handing knowledge to another, on record.

The obvious objection is that people can already share a document over chat or
email. The point here is not the transfer, it is the **record** of it: who
explained what to whom, which files went with it, that the receiver confirmed
they had it, and when. Chat does not answer "who knows this service now?" six
months later; this does.

The flow is deliberately two-sided. A sender requests, a receiver accepts, and
only the **receiver** can mark it complete — a sender who could close their own
transfer would turn the record into a self-certification, which is exactly the
thing it is meant to replace.
"""

from django.db import models

from accounts.models import Employee, TimeStamped


class KnowledgeTransfer(TimeStamped):
    REQUESTED = "requested"
    ACCEPTED = "accepted"
    DECLINED = "declined"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    STATUS_CHOICES = [
        (REQUESTED, "Requested"),
        (ACCEPTED, "Accepted"),
        (DECLINED, "Declined"),
        (COMPLETED, "Completed"),
        (CANCELLED, "Cancelled"),
    ]

    # Statuses in which the sender may still edit the content. Once the
    # receiver has accepted, the thing they accepted stops moving.
    EDITABLE = (REQUESTED,)

    from_employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                      related_name="knowledge_shared")
    to_employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                    related_name="knowledge_received")

    title = models.CharField(max_length=200)
    # Free text, so a team can use whatever vocabulary it already uses
    # ("Payments service", "Onboarding", "Release process") instead of a
    # fixed list someone has to maintain.
    topic = models.CharField(max_length=120, blank=True, default="")
    project = models.ForeignKey("projects.Project", null=True, blank=True,
                                on_delete=models.SET_NULL,
                                related_name="knowledge_transfers")
    summary = models.TextField(blank=True, default="")
    # Kept apart from `summary` because it is the part people come back for,
    # and the detail screen renders it in a monospaced block.
    code_explanation = models.TextField(blank=True, default="")
    reference_links = models.TextField(blank=True, default="")

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=REQUESTED)
    # What the receiver said when they accepted, declined or signed off.
    response_note = models.TextField(blank=True, default="")

    responded_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-createdAt"]
        indexes = [
            models.Index(fields=["to_employee", "status"]),
            models.Index(fields=["from_employee", "status"]),
        ]

    def __str__(self):
        return f"{self.title} ({self.status})"


class KnowledgeTransferFile(TimeStamped):
    transfer = models.ForeignKey(KnowledgeTransfer, on_delete=models.CASCADE,
                                 related_name="files")
    file = models.FileField(upload_to="knowledge/")
    original_name = models.CharField(max_length=255, blank=True, default="")
    content_type = models.CharField(max_length=120, blank=True, default="")
    size = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["createdAt"]
