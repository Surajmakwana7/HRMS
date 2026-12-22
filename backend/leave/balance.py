"""Recomputing the monthly leave ledger.

The original server derives these rows rather than storing them by hand —
`/leave-balance-recompute` exists to rebuild them — so this does the same:
walk the financial year a month at a time, crediting the accrual and any
extra days worked, and debiting the leave actually approved.
"""
from datetime import date
from decimal import Decimal

from django.conf import settings

from .models import (
    HALF_DAY_VALUES,
    STATUS_APPROVED,
    TYPE_EXTRA,
    TYPE_LEAVE,
    LeaveDate,
    LeaveMonthBalance,
)


def financial_year_months(start_year):
    """April of `start_year` through March of the next, in order."""
    start = settings.FINANCIAL_YEAR_START_MONTH
    return ([(start_year, m) for m in range(start, 13)]
            + [(start_year + 1, m) for m in range(1, start)])


def financial_year_of(day):
    """The financial year a date falls in, named by the April it opened."""
    return day.year if day.month >= settings.FINANCIAL_YEAR_START_MONTH else day.year - 1


def _day_total(employee_id, year, month, entry_type):
    """Approved days in one month, counting a half day as 0.5.

    `approved_leave_type` wins where an approver set it, matching how the
    rest of the app reads a day.
    """
    rows = LeaveDate.objects.filter(
        leave__employee_id=employee_id,
        leave__is_deleted=False,
        leave__leave_status=STATUS_APPROVED,
        leave__type=entry_type,
        date__year=year,
        date__month=month,
    ).values_list("approved_leave_type", "requested_leave_type")

    total = Decimal("0")
    for approved, requested in rows:
        kind = approved or requested
        total += Decimal("0.5") if kind in HALF_DAY_VALUES else Decimal("1")
    return total


def leave_taken_in(employee_id, year, month):
    return _day_total(employee_id, year, month, TYPE_LEAVE)


def extra_days_in(employee_id, year, month):
    return _day_total(employee_id, year, month, TYPE_EXTRA)


def recompute(employee, start_year, *, accrual=None):
    """Rebuild one employee's ledger for a financial year, in order.

    Months still ahead are written too, so the screen shows the whole year,
    but they accrue nothing yet.
    """
    accrual = Decimal(str(settings.LEAVE_ACCRUAL_PER_MONTH if accrual is None else accrual))

    joined = employee.date_of_joining
    this_month = date.today().replace(day=1)
    running = Decimal("0")
    rows = []

    for year, month in financial_year_months(start_year):
        first = date(year, month, 1)
        # Nothing accrues before someone joins, or before the month arrives.
        started = joined is None or first >= joined.replace(day=1)
        earned = started and first <= this_month

        credit = accrual if earned else Decimal("0")
        taken = leave_taken_in(employee.id, year, month) if started else Decimal("0")
        extra = extra_days_in(employee.id, year, month) if started else Decimal("0")

        row, _ = LeaveMonthBalance.objects.get_or_create(
            employee=employee, year=year, month=month)
        closing = running + credit + extra - taken

        row.prev_leave_balance = running
        row.paid_leave = credit
        row.leave_taken = taken
        row.extra_days = extra
        row.leave_balance = closing
        row.save(update_fields=["prev_leave_balance", "paid_leave", "leave_taken",
                                "extra_days", "leave_balance", "updatedAt"])
        rows.append(row)
        running = closing

    return rows
