"""Publish demo salary slips so the Salary Slips screen has something to read.

The PDF is generated rather than shipped as a fixture: a real payslip is the
one file in this system nobody should commit to a repo, even a fake one.
"""
from datetime import date
from decimal import Decimal
from io import BytesIO

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from accounts.models import Employee
from payroll.models import MONTH_NAMES, SalarySlip

MONTHS_BACK = 6
COMPANY = "BirajTech Services Pvt. Ltd."

# Monthly gross by seniority, so the numbers differ per person but stay stable
# across re-runs.
BANDS = [45000, 55000, 65000, 80000, 95000]


def _band(employee):
    return Decimal(BANDS[employee.id % len(BANDS)])


def _pdf(employee, year, month, gross, deductions, net):
    buffer = BytesIO()
    page = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    y = height - 70

    page.setFont("Helvetica-Bold", 16)
    page.drawString(50, y, COMPANY)
    page.setFont("Helvetica", 11)
    page.drawString(50, y - 20, f"Payslip for {MONTH_NAMES[month]} {year}")

    y -= 60
    page.setFont("Helvetica-Bold", 11)
    page.drawString(50, y, "Employee")
    page.setFont("Helvetica", 11)
    page.drawString(150, y, employee.full_name)
    page.drawString(50, y - 18, "Employee ID")
    page.drawString(150, y - 18, str(employee.id))

    y -= 60
    basic = (gross * Decimal("0.5")).quantize(Decimal("0.01"))
    hra = (gross * Decimal("0.3")).quantize(Decimal("0.01"))
    other = gross - basic - hra
    pf = (basic * Decimal("0.12")).quantize(Decimal("0.01"))
    tax = deductions - pf

    rows = [
        ("Basic", basic), ("HRA", hra), ("Other allowances", other),
        ("Gross pay", gross), ("Provident fund", -pf), ("TDS", -tax),
        ("Net pay", net),
    ]
    for label, amount in rows:
        bold = label in ("Gross pay", "Net pay")
        page.setFont("Helvetica-Bold" if bold else "Helvetica", 11)
        page.drawString(50, y, label)
        page.drawRightString(300, y, f"{amount:,.2f}")
        y -= 20

    page.setFont("Helvetica-Oblique", 9)
    page.drawString(50, 60, "Demo data. Not a real payslip.")
    page.showPage()
    page.save()
    return buffer.getvalue()


def _periods(today, count):
    year, month = today.year, today.month
    for _ in range(count):
        month -= 1
        if month == 0:
            year, month = year - 1, 12
        yield year, month


class Command(BaseCommand):
    help = "Publish demo salary slips for every active employee."

    def add_arguments(self, parser):
        parser.add_argument("--months", type=int, default=MONTHS_BACK)

    def handle(self, *args, **options):
        today = date.today()
        publisher = Employee.objects.filter(user__username="admin").first()
        written = skipped = 0

        for employee in Employee.objects.filter(is_active=True):
            gross = _band(employee)
            for year, month in _periods(today, options["months"]):
                if SalarySlip.objects.filter(employee=employee, year=year,
                                             month=month, is_deleted=False).exists():
                    skipped += 1
                    continue
                deductions = (gross * Decimal("0.14")).quantize(Decimal("0.01"))
                net = gross - deductions
                pdf = _pdf(employee, year, month, gross, deductions, net)
                name = f"payslip-{employee.id}-{year}-{month:02d}.pdf"
                slip = SalarySlip(
                    employee=employee, year=year, month=month,
                    original_name=name, content_type="application/pdf",
                    size=len(pdf), gross_pay=gross, deductions=deductions,
                    net_pay=net, published_by=publisher,
                    published_at=timezone.now())
                slip.file.save(name, ContentFile(pdf), save=False)
                slip.save()
                written += 1

        self.stdout.write(self.style.SUCCESS(
            f"{written} slips published, {skipped} already there."))
