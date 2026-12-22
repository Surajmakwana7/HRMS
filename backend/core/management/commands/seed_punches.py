"""Seed a fortnight of plausible punches so the attendance chart has data.

Days vary on purpose: a normal day, one worked through lunch, one with a long
errand, one with a missed punch, and weekends left empty. That exercises every
branch of `day_summary` rather than drawing fourteen identical bars.
"""

from datetime import datetime, time, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import Employee
from attendance.models import DIRECTION_IN, DIRECTION_OUT, Punch

# (in, out) pairs per day, as wall-clock times.
PATTERNS = {
    # 240 + 300 = 540 in-office, comfortably over the 525-minute full day.
    "normal": [((9, 30), (13, 30)), ((14, 30), (19, 30))],
    # Worked through the break: 585 raw, 525 after the lunch hour comes off.
    "through_lunch": [((9, 15), (19, 0))],
    "long_errand": [((9, 45), (12, 0)), ((15, 30), (19, 30))],
    "short": [((10, 0), (13, 30)), ((14, 30), (16, 30))],
    # A missing punch out: the device dropped the evening swipe.
    "missed_out": [((9, 20), None)],
}
ROTATION = ["normal", "through_lunch", "normal", "long_errand", "short",
            "normal", "missed_out", "normal", "normal", "through_lunch"]


class Command(BaseCommand):
    help = "Seed two weeks of punches for an employee."

    def add_arguments(self, parser):
        parser.add_argument("--username", default="suraj")
        parser.add_argument("--days", type=int, default=14)

    @transaction.atomic
    def handle(self, *args, **opts):
        employee = Employee.objects.filter(user__username=opts["username"]).first()
        if employee is None:
            self.stderr.write(f"No employee for user {opts['username']!r}")
            return

        today = timezone.localdate()
        made = skipped = 0
        working_index = 0

        for offset in range(opts["days"], 0, -1):
            day = today - timedelta(days=offset)
            if day.weekday() >= 5:  # weekends stay empty
                skipped += 1
                continue

            pattern = PATTERNS[ROTATION[working_index % len(ROTATION)]]
            working_index += 1

            if Punch.objects.filter(employee=employee,
                                    punched_at__date=day).exists():
                continue

            for entry, exit_at in pattern:
                Punch.objects.create(
                    employee=employee, direction=DIRECTION_IN,
                    punched_at=self._at(day, entry), device_type="device",
                    emp_code=employee.easy_time_id or employee.employee_code)
                made += 1
                if exit_at is None:
                    continue
                Punch.objects.create(
                    employee=employee, direction=DIRECTION_OUT,
                    punched_at=self._at(day, exit_at), device_type="device",
                    emp_code=employee.easy_time_id or employee.employee_code)
                made += 1

        self.stdout.write(self.style.SUCCESS(
            f"{made} punches over {opts['days']} days "
            f"({skipped} weekend days left empty)"))

    @staticmethod
    def _at(day, hhmm):
        return timezone.make_aware(datetime.combine(day, time(*hhmm)))
