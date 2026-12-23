"""Salary slips: what HR published to an employee, and whether they got it.

A payslip is the most sensitive file this system holds, so two decisions are
made here rather than left to the view:

1. **The file does not live under `MEDIA_ROOT`.** Everything in `media/` is
   served by the static handler with no authentication at all — fine for a
   project avatar, not for somebody's net pay. These bytes go to a separate
   root that nothing serves, and reach the employee only through
   `payroll.views.salary_slip_download`, which checks who is asking.
2. **One slip per employee per month.** Re-uploading the same month replaces
   the file instead of stacking a second row, because two slips for March is
   a question ("which one is real?") rather than a record.

`acknowledged_at` exists so HR can answer "did they actually receive it?"
without asking. Nothing is gated on it — it is evidence, not a workflow.
"""

from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.db import models

from accounts.models import Employee, TimeStamped

MONTH_NAMES = ["", "January", "February", "March", "April", "May", "June",
               "July", "August", "September", "October", "November", "December"]

# Deliberately not MEDIA_ROOT — see the module docstring.
private_storage = FileSystemStorage(location=settings.PRIVATE_ROOT)


class SalarySlip(TimeStamped):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="salary_slips")
    year = models.PositiveSmallIntegerField()
    month = models.PositiveSmallIntegerField()

    file = models.FileField(upload_to="salary_slips/", storage=private_storage)
    original_name = models.CharField(max_length=255, blank=True, default="")
    content_type = models.CharField(max_length=120, blank=True, default="")
    size = models.PositiveIntegerField(default=0)

    # Optional: HR may publish the PDF alone. When present these drive the
    # list's columns, so an employee can scan a year without opening twelve
    # files.
    gross_pay = models.DecimalField(max_digits=12, decimal_places=2,
                                    null=True, blank=True)
    deductions = models.DecimalField(max_digits=12, decimal_places=2,
                                     null=True, blank=True)
    net_pay = models.DecimalField(max_digits=12, decimal_places=2,
                                  null=True, blank=True)
    note = models.TextField(blank=True, default="")

    published_by = models.ForeignKey(Employee, null=True, blank=True,
                                     on_delete=models.SET_NULL,
                                     related_name="salary_slips_published")
    published_at = models.DateTimeField(null=True, blank=True)
    acknowledged_at = models.DateTimeField(null=True, blank=True)

    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-year", "-month"]
        constraints = [
            models.UniqueConstraint(fields=["employee", "year", "month"],
                                    name="one_salary_slip_per_month"),
        ]
        indexes = [models.Index(fields=["employee", "year", "month"])]

    def __str__(self):
        return f"{self.employee_id} {self.period_label}"

    @property
    def period_label(self):
        name = MONTH_NAMES[self.month] if 1 <= self.month <= 12 else str(self.month)
        return f"{name} {self.year}"
