"""Punches, attendance days, missed-punch alerts and project time logs.

Punch rows mirror what a BioTime/EasyTime device reports: one row per swipe,
with a direction and a device. Daily totals are derived from them rather than
stored, so a corrected punch fixes the day without a rebuild step.
"""

from django.db import models

from accounts.models import Employee, TimeStamped

DIRECTION_IN = "in"
DIRECTION_OUT = "out"
DIRECTION_CHOICES = [(DIRECTION_IN, "In"), (DIRECTION_OUT, "Out")]

# The attendance chart treats 13:30-14:30 as lunch and excludes it from
# in-office time; see `lunch_window` in views.py.


class Punch(TimeStamped):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="punches")
    punched_at = models.DateTimeField()
    direction = models.CharField(max_length=4, choices=DIRECTION_CHOICES, default=DIRECTION_IN)
    device_type = models.CharField(max_length=40, blank=True, default="web")
    # Kept so device rows can be reconciled with the employee record later.
    emp_code = models.CharField(max_length=60, blank=True, default="")
    is_manual = models.BooleanField(default=False)
    note = models.CharField(max_length=255, blank=True, default="")

    class Meta:
        ordering = ["punched_at"]
        indexes = [models.Index(fields=["employee", "punched_at"]),
                   models.Index(fields=["emp_code"])]

    def __str__(self):
        return f"{self.employee_id} {self.direction} {self.punched_at:%Y-%m-%d %H:%M}"


class WorkingSession(TimeStamped):
    """Which project an employee is punched in against.

    `/start-working-on-project` opens one and closes the previous, so at most
    one session per employee is open at a time.
    """

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="working_sessions")
    project = models.ForeignKey("projects.Project", null=True, blank=True,
                                on_delete=models.SET_NULL, related_name="working_sessions")
    task = models.ForeignKey("projects.Task", null=True, blank=True,
                             on_delete=models.SET_NULL, related_name="working_sessions")
    started_at = models.DateTimeField()
    ended_at = models.DateTimeField(null=True, blank=True)
    # The punch-out dialog sends a rich-text work summary as Draft.js raw
    # JSON, which runs well past any sensible varchar length.
    note = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-started_at"]
        indexes = [models.Index(fields=["employee", "ended_at"])]

    @property
    def minutes(self):
        from django.utils import timezone

        end = self.ended_at or timezone.now()
        return int((end - self.started_at).total_seconds() // 60)


class MissedPunchAlert(TimeStamped):
    """Raised when a day has an odd number of punches or none at all."""

    STATUS_OPEN = "open"
    STATUS_RESOLVED = "resolved"
    STATUS_LEAVE = "leave"
    STATUS_CHOICES = [(STATUS_OPEN, "Open"), (STATUS_RESOLVED, "Resolved"),
                      (STATUS_LEAVE, "Converted to leave")]

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="missed_punch_alerts")
    date = models.DateField()
    reason = models.CharField(max_length=255, blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_OPEN)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-date"]
        unique_together = [("employee", "date")]


class IpSetting(TimeStamped):
    """Office networks punches may originate from.

    Stored rather than hard-coded because `/get_ip_setting` and
    `/admin-setting` let an admin change them from the UI.
    """

    label = models.CharField(max_length=120, blank=True, default="")
    ip_address = models.CharField(max_length=64)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["label"]
