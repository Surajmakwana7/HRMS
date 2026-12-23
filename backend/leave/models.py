"""Leave requests, per-day breakdown, balances, holidays.

A request carries a header plus one `LeaveDate` per calendar day, because the
client lets an approver change a single day from full to half or reject it
individually (`pages/Emplyoee/Leave/ShowLeaveDates.js`).
"""

from django.db import models

from accounts.models import Employee, TimeStamped

# Literals the client compares against directly; changing them breaks the UI.
STATUS_REQUEST = "request"
STATUS_APPROVED = "approved"
STATUS_REJECT = "reject"
STATUS_CHOICES = [
    (STATUS_REQUEST, "Requested"),
    (STATUS_APPROVED, "Approved"),
    (STATUS_REJECT, "Rejected"),
]

TYPE_FULLDAY = "fullday"
TYPE_HALFDAY = "halfday"
# The client is not consistent about half days: the add dialog writes
# "halfday" while the per-date editor and its own counter use "firstHalf" /
# "secondHalf". All three are accepted and all three count as half a day.
HALF_DAY_VALUES = {TYPE_HALFDAY, "firstHalf", "secondHalf"}
TYPE_CHOICES = [
    (TYPE_FULLDAY, "Full day"),
    (TYPE_HALFDAY, "Half day"),
    ("firstHalf", "First half"),
    ("secondHalf", "Second half"),
]

REASON_CHOICES = [("leave", "Leave"), ("resign", "Resign"), ("report", "Report")]

# The add dialog's radio: a normal leave, or an extra day worked. The client
# renders anything that is not "leave" as "Extra day".
TYPE_LEAVE = "leave"
TYPE_EXTRA = "extra"
ENTRY_TYPE_CHOICES = [(TYPE_LEAVE, "Leave"), (TYPE_EXTRA, "Extra day")]


class Leave(TimeStamped):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="leaves")
    leave_date = models.DateField()
    to_date = models.DateField(null=True, blank=True)

    reason = models.CharField(max_length=255, blank=True, default="")
    reason_type = models.CharField(max_length=20, choices=REASON_CHOICES, default="leave")
    # Leave taken, or an extra day worked that credits the balance.
    type = models.CharField(max_length=20, choices=ENTRY_TYPE_CHOICES, default=TYPE_LEAVE)
    description = models.TextField(blank=True, default="")

    leave_status = models.CharField(max_length=20, choices=STATUS_CHOICES,
                                    default=STATUS_REQUEST)
    # Leave taken either side of a holiday or weekend, which some policies
    # charge for the gap as well. Employees can be exempted — see
    # Employee.is_sandwich_blacklisted.
    is_sandwich = models.BooleanField(default=False)

    acknowledged_at = models.DateTimeField(null=True, blank=True)
    acknowledged_by = models.ForeignKey(Employee, null=True, blank=True,
                                        on_delete=models.SET_NULL,
                                        related_name="acknowledged_leaves")
    actioned_by = models.ForeignKey(Employee, null=True, blank=True,
                                    on_delete=models.SET_NULL,
                                    related_name="actioned_leaves")
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-leave_date"]
        indexes = [
            models.Index(fields=["employee", "leave_status"]),
            models.Index(fields=["leave_date"]),
        ]

    def __str__(self):
        return f"{self.employee_id} {self.leave_date} {self.leave_status}"

    def _effective_kinds(self):
        """The decided type of each day: approved when set, else requested."""
        for day in self.leavedates.all():
            kind = day.approved_leave_type or day.requested_leave_type
            if kind and str(kind).lower() != "reject":
                yield kind

    @property
    def total_days(self):
        """Half days count as 0.5, matching how balances are deducted."""
        total = 0.0
        for kind in self._effective_kinds():
            total += 0.5 if kind in HALF_DAY_VALUES else 1.0
        return total

    @property
    def full_day_count(self):
        return sum(1 for k in self._effective_kinds() if k not in HALF_DAY_VALUES)

    @property
    def half_day_count(self):
        return sum(1 for k in self._effective_kinds() if k in HALF_DAY_VALUES)


class LeaveDate(TimeStamped):
    """One calendar day of a request.

    `approved_leave_type` stays null until an approver touches the day; the
    client then falls back to `requested_leave_type` for display.
    """

    leave = models.ForeignKey(Leave, on_delete=models.CASCADE, related_name="leavedates")
    date = models.DateField()
    requested_leave_type = models.CharField(max_length=20, choices=TYPE_CHOICES,
                                            default=TYPE_FULLDAY)
    approved_leave_type = models.CharField(max_length=20, null=True, blank=True)

    class Meta:
        ordering = ["date"]
        unique_together = [("leave", "date")]

    def __str__(self):
        return f"{self.leave_id} {self.date}"


class LeaveBalance(TimeStamped):
    """Yearly allowance and usage per employee."""

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="leave_balances")
    year = models.PositiveIntegerField()
    allotted = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    used = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    carried_forward = models.DecimalField(max_digits=6, decimal_places=2, default=0)

    class Meta:
        ordering = ["-year"]
        unique_together = [("employee", "year")]

    @property
    def remaining(self):
        return float(self.allotted) + float(self.carried_forward) - float(self.used)


class LeaveMonthBalance(TimeStamped):
    """One row per employee per month — the ledger the Balance screen shows.

    The financial year runs April to March, and each row carries the balance
    it opened with so the screen can show the running total without
    recomputing it client-side.
    """

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="leave_month_balances")
    year = models.PositiveIntegerField()
    month = models.PositiveSmallIntegerField()

    prev_leave_balance = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    paid_leave = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    leave_taken = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    extra_days = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    paid_days = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    leave_balance = models.DecimalField(max_digits=6, decimal_places=2, default=0)

    comment = models.TextField(blank=True, default="")
    all_report_submit = models.BooleanField(default=False)

    class Meta:
        ordering = ["year", "month"]
        unique_together = [("employee", "year", "month")]
        indexes = [models.Index(fields=["employee", "year", "month"])]

    def __str__(self):
        return f"{self.employee_id} {self.year}-{self.month:02d}"


class Holiday(TimeStamped):
    name = models.CharField(max_length=160)
    date = models.DateField()
    # Optional: some offices observe different days.
    company = models.ForeignKey("accounts.Company", null=True, blank=True,
                                on_delete=models.CASCADE, related_name="holidays")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["date"]

    def __str__(self):
        return f"{self.date} {self.name}"


class ExcelLeaveUpload(TimeStamped):
    """An uploaded balance sheet, kept so the import can be audited."""

    file = models.FileField(upload_to="excel-leave/")
    original_name = models.CharField(max_length=255, blank=True, default="")
    year = models.PositiveIntegerField(null=True, blank=True)
    uploaded_by = models.ForeignKey(Employee, null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="leave_uploads")
    row_count = models.PositiveIntegerField(default=0)
    discrepancy_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-createdAt"]


class ExcelLeaveRow(TimeStamped):
    """One parsed row of an upload."""

    upload = models.ForeignKey(ExcelLeaveUpload, on_delete=models.CASCADE, related_name="rows")
    employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="excel_leave_rows")
    employee_code = models.CharField(max_length=60, blank=True, default="")
    employee_name = models.CharField(max_length=160, blank=True, default="")
    year = models.PositiveIntegerField(null=True, blank=True)
    allotted = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    used = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    # The month's ledger, as the HR Leave Report shows it.
    month = models.PositiveSmallIntegerField(null=True, blank=True)
    prev_leave_balance = models.FloatField(default=0)
    leave_taken = models.FloatField(default=0)
    paid_leave = models.FloatField(default=0)
    extra_days = models.FloatField(default=0)
    leave_balance = models.FloatField(default=0)
    paid_days = models.FloatField(default=0)
    is_edited = models.BooleanField(default=False)

    class Meta:
        ordering = ["id"]


class ExcelLeaveDiscrepancy(TimeStamped):
    """A sheet value that disagrees with the computed balance.

    Kept rather than auto-corrected: the sheet is often the source of truth for
    history the system never saw, so a human decides which side wins.
    """

    upload = models.ForeignKey(ExcelLeaveUpload, on_delete=models.CASCADE,
                               related_name="discrepancies")
    employee = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="leave_discrepancies")
    field = models.CharField(max_length=60, blank=True, default="")
    sheet_value = models.CharField(max_length=60, blank=True, default="")
    system_value = models.CharField(max_length=60, blank=True, default="")
    note = models.TextField(blank=True, default="")
    resolved = models.BooleanField(default=False)
    resolved_at = models.DateTimeField(null=True, blank=True)
    month = models.PositiveSmallIntegerField(null=True, blank=True)
    year = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        ordering = ["-createdAt"]
