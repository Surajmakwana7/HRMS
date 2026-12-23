"""Credentials, announcements, incidents, handover, notifications, feedback,
party orders and action logs.

These are the cross-cutting features that do not belong to employees, leave or
projects but share the same HR surface.
"""

from django.db import models

from accounts.models import Employee, TimeStamped


# --------------------------------------------------------------------------
# credential vault
# --------------------------------------------------------------------------

class Credential(TimeStamped):
    """A stored login.

    The screen keeps every field of the form in `text` as a JSON string and
    denormalises only what the table shows: title, type and url/host. The
    secret is held as written, because the vault displays and copies it back
    — see LIMITATIONS.md.
    """

    TYPE_CHOICES = [
        ("git", "Git"), ("website", "Website"), ("server", "Server"),
        ("database", "Database"), ("other", "Other"),
    ]

    title = models.CharField(max_length=200)
    # Never null: the table calls `type.charAt(0)` without a guard.
    type = models.CharField(max_length=40, choices=TYPE_CHOICES, default="other")
    text = models.TextField(blank=True, default="{}")
    url = models.CharField(max_length=500, blank=True, default="")
    host = models.CharField(max_length=255, blank=True, default="")

    owner = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                              related_name="credentials")
    project = models.ForeignKey("projects.Project", null=True, blank=True,
                                on_delete=models.SET_NULL, related_name="credentials")
    # Personal credentials are visible only to their owner.
    is_personal = models.BooleanField(default=False)
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["title"]

    def __str__(self):
        return self.title


class CredentialFile(TimeStamped):
    credential = models.ForeignKey(Credential, on_delete=models.CASCADE, related_name="files")
    file = models.FileField(upload_to="credentials/")
    is_deleted = models.BooleanField(default=False)


class CredentialShare(TimeStamped):
    credential = models.ForeignKey(Credential, on_delete=models.CASCADE, related_name="shares")
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="shared_credentials")
    can_edit = models.BooleanField(default=False)

    class Meta:
        unique_together = [("credential", "employee")]


class CredentialPin(TimeStamped):
    """Per-employee pinning, so two people can pin different credentials."""

    credential = models.ForeignKey(Credential, on_delete=models.CASCADE, related_name="pins")
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="pinned_credentials")

    class Meta:
        unique_together = [("credential", "employee")]


# --------------------------------------------------------------------------
# announcements
# --------------------------------------------------------------------------

class Announcement(TimeStamped):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                   related_name="announcements")
    # Public ones show in the header strip for everyone, including the
    # pre-login screens.
    is_public = models.BooleanField(default=True)
    # Popup announcements interrupt with a modal on next load.
    is_popup = models.BooleanField(default=False)
    active = models.BooleanField(default=True)
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-createdAt"]

    def __str__(self):
        return self.title


class AnnouncementRead(TimeStamped):
    announcement = models.ForeignKey(Announcement, on_delete=models.CASCADE,
                                     related_name="reads")
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="announcement_reads")

    class Meta:
        unique_together = [("announcement", "employee")]


# --------------------------------------------------------------------------
# incidents
# --------------------------------------------------------------------------

class Incident(TimeStamped):
    SEVERITY_CHOICES = [("low", "Low"), ("medium", "Medium"), ("high", "High"),
                        ("critical", "Critical")]
    STATUS_CHOICES = [("open", "Open"), ("in_progress", "In progress"),
                      ("resolved", "Resolved"), ("closed", "Closed")]

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="incidents")
    category = models.CharField(max_length=80, blank=True, default="")
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, default="low")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open")
    date_of_incident = models.DateField(null=True, blank=True)
    details = models.TextField(blank=True, default="")
    action_taken = models.TextField(blank=True, default="")

    added_by = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="incidents_added")
    edited_by = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                  related_name="incidents_edited")
    deleted_by = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                   related_name="incidents_deleted")
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-date_of_incident", "-createdAt"]


# --------------------------------------------------------------------------
# notice-period handover
# --------------------------------------------------------------------------

class Handover(TimeStamped):
    """What a leaver hands to whom during notice period."""

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="handovers")
    handover_to = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                    related_name="handovers_received")
    project = models.ForeignKey("projects.Project", null=True, blank=True,
                                on_delete=models.SET_NULL, related_name="handovers")
    title = models.CharField(max_length=200, blank=True, default="")
    notes = models.TextField(blank=True, default="")

    # The three states the UI tabs on.
    pending = models.BooleanField(default=True)
    accepted = models.BooleanField(default=False)
    rejected = models.BooleanField(default=False)
    # The receiver's answer, in the screens' own words: "Accept", "Reject" or null.
    ack_by_handover_emp = models.CharField(max_length=10, null=True, blank=True)
    is_submit = models.BooleanField(default=False)
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-createdAt"]


class HandoverFile(TimeStamped):
    handover = models.ForeignKey(Handover, on_delete=models.CASCADE, related_name="files")
    file = models.FileField(upload_to="handover/")
    original_name = models.CharField(max_length=255, blank=True, default="")

    class Meta:
        ordering = ["-createdAt"]


# --------------------------------------------------------------------------
# notifications
# --------------------------------------------------------------------------

class Notification(TimeStamped):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="notifications")
    title = models.CharField(max_length=200, blank=True, default="")
    body = models.TextField(blank=True, default="")
    # Where clicking it should land, e.g. /projects/4/detail.
    link = models.CharField(max_length=255, blank=True, default="")
    is_read = models.BooleanField(default=False)
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-createdAt"]
        indexes = [models.Index(fields=["employee", "is_read"])]


class PushSubscription(TimeStamped):
    """A browser push endpoint, one row per device."""

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="push_subscriptions")
    endpoint = models.TextField(unique=True)
    p256dh = models.CharField(max_length=255, blank=True, default="")
    auth = models.CharField(max_length=255, blank=True, default="")

    class Meta:
        ordering = ["-createdAt"]


# --------------------------------------------------------------------------
# feedback and bug reports
# --------------------------------------------------------------------------

class Feedback(TimeStamped):
    employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="feedback")
    body = models.TextField(blank=True, default="")
    # The dialog is four separate prompts, not one box.
    general_feedback = models.TextField(blank=True, default="")
    wild_zone_idea = models.TextField(blank=True, default="")
    improvements_osis = models.TextField(blank=True, default="")
    shoutout = models.TextField(blank=True, default="")
    rating = models.PositiveSmallIntegerField(null=True, blank=True)
    # "feedback" from the smiley dialog, "bug" or "suggestion" from the header.
    kind = models.CharField(max_length=20, default="feedback")
    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ["-createdAt"]


# --------------------------------------------------------------------------
# party menu
# --------------------------------------------------------------------------

class Party(TimeStamped):
    title = models.CharField(max_length=200, blank=True, default="")
    held_on = models.DateField(null=True, blank=True)
    is_open = models.BooleanField(default=True)
    created_by = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                   related_name="parties")

    class Meta:
        ordering = ["-createdAt"]
        verbose_name_plural = "parties"


class PartyItem(TimeStamped):
    party = models.ForeignKey(Party, on_delete=models.CASCADE, related_name="items")
    name = models.CharField(max_length=160)

    class Meta:
        ordering = ["name"]


class PartyOrder(TimeStamped):
    """One employee's choice for a party."""

    party = models.ForeignKey(Party, on_delete=models.CASCADE, related_name="orders")
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="party_orders")
    item = models.ForeignKey(PartyItem, null=True, blank=True, on_delete=models.SET_NULL,
                             related_name="orders")
    note = models.CharField(max_length=255, blank=True, default="")
    attending = models.BooleanField(default=True)

    class Meta:
        ordering = ["-createdAt"]
        unique_together = [("party", "employee")]


# --------------------------------------------------------------------------
# audit
# --------------------------------------------------------------------------

class ActionLog(TimeStamped):
    """Who changed what, for the user-logs screen."""

    employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="action_logs")
    action = models.CharField(max_length=80)
    entity = models.CharField(max_length=80, blank=True, default="")
    entity_id = models.CharField(max_length=60, blank=True, default="")
    detail = models.TextField(blank=True, default="")
    ip_address = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        ordering = ["-createdAt"]
        indexes = [models.Index(fields=["employee", "-createdAt"])]


class Release(TimeStamped):
    """A "what's new" entry, shown once per user after login."""

    version = models.CharField(max_length=40)
    title = models.CharField(max_length=200, blank=True, default="")
    release_date = models.DateField(null=True, blank=True)
    # Stored as JSON lists; the modal maps over them directly.
    features = models.JSONField(default=list, blank=True)
    bug_fixes = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-release_date", "-id"]

    def __str__(self):
        return f"v{self.version}"


class ReleaseSeen(TimeStamped):
    release = models.ForeignKey(Release, on_delete=models.CASCADE, related_name="seen_by")
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="releases_seen")

    class Meta:
        unique_together = [("release", "employee")]
