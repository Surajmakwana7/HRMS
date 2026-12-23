"""Timesheets: what an employee actually did, day by day, for one month.

The kanban board already knows which tasks exist and the punch clock already
knows how long somebody was at work. Neither answers the question a timesheet
answers: *on which work did those hours go?* A task can sit "in progress" for
three weeks while the real effort went to a production incident nobody opened
a card for.

The unit is a month, not a day, because that is the unit the sheet is
reviewed, exported and filed in. Entries are day-wise rows inside it.

The lifecycle is deliberately one-way until somebody with people access
reopens it: once a sheet is submitted, its rows freeze. A sheet an employee
could keep editing after review is not a record, it is a draft that happens to
have a signature on it.
"""

from django.db import models

from accounts.models import Employee, TimeStamped

MONTH_NAMES = ["", "January", "February", "March", "April", "May", "June",
               "July", "August", "September", "October", "November", "December"]

# Nobody works more than this in one day, so a day total above it is a typo
# (8 typed as 80) rather than a heroic week.
MAX_HOURS_PER_DAY = 24


class Timesheet(TimeStamped):
    DRAFT = "draft"
    SUBMITTED = "submitted"
    APPROVED = "approved"
    REJECTED = "rejected"
    STATUS_CHOICES = [
        (DRAFT, "Draft"),
        (SUBMITTED, "Submitted"),
        (APPROVED, "Approved"),
        (REJECTED, "Rejected"),
    ]

    # Statuses in which rows may still be written. A rejected sheet is open
    # again on purpose — the reviewer sent it back to be fixed.
    EDITABLE = (DRAFT, REJECTED)

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="timesheets")
    year = models.PositiveSmallIntegerField()
    month = models.PositiveSmallIntegerField()

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=DRAFT)
    note = models.TextField(blank=True, default="")

    submitted_at = models.DateTimeField(null=True, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(Employee, null=True, blank=True,
                                    on_delete=models.SET_NULL,
                                    related_name="timesheets_reviewed")
    review_note = models.TextField(blank=True, default="")

    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-year", "-month"]
        # One sheet per employee per month. Two sheets for March would make
        # "March's hours" ambiguous, which defeats the point of the record.
        constraints = [
            models.UniqueConstraint(fields=["employee", "year", "month"],
                                    name="one_timesheet_per_month"),
        ]
        indexes = [models.Index(fields=["employee", "year", "month"])]

    def __str__(self):
        return f"{self.employee_id} {self.period_label} ({self.status})"

    @property
    def period_label(self):
        name = MONTH_NAMES[self.month] if 1 <= self.month <= 12 else str(self.month)
        return f"{name} {self.year}"

    @property
    def is_editable(self):
        return self.status in self.EDITABLE


class TimesheetEntry(TimeStamped):
    """One piece of work on one day.

    `task_title` is free text rather than a required link to a kanban card:
    plenty of real work (a call, an incident, a code review) never becomes a
    card, and a timesheet that could only describe carded work would quietly
    under-report. `task` links to the card when there is one.
    """

    timesheet = models.ForeignKey(Timesheet, on_delete=models.CASCADE,
                                  related_name="entries")
    date = models.DateField()
    task_title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    hours = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    # Free text for the same reason the knowledge-transfer topic is: teams
    # already have their own words for this.
    work_type = models.CharField(max_length=60, blank=True, default="")

    project = models.ForeignKey("projects.Project", null=True, blank=True,
                                on_delete=models.SET_NULL,
                                related_name="timesheet_entries")
    task = models.ForeignKey("projects.Task", null=True, blank=True,
                             on_delete=models.SET_NULL,
                             related_name="timesheet_entries")

    class Meta:
        ordering = ["date", "createdAt"]
        indexes = [models.Index(fields=["timesheet", "date"])]

    def __str__(self):
        return f"{self.date} {self.task_title} ({self.hours}h)"
