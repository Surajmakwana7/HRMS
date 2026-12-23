"""Give every screen something to show in a demo.

Fills only what is still empty, so it is safe to run again and never touches
data people entered. Everything is fictional. Run `seed` and `seed_demo` first.
"""

import io
import json
from datetime import date, datetime, time, timedelta

from django.core.files.base import ContentFile
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import Employee
from assistant.ingest import ingest
from assistant.models import PolicyDocument
from attendance.models import Punch
from employee_profile.models import BankDetail
from inventory.models import Asset, AssetModel, Brand, Item, Supplier
from knowledge.models import KnowledgeTransfer
from leave.balance import financial_year_of, recompute
from leave.models import (STATUS_APPROVED, STATUS_REQUEST, TYPE_FULLDAY, ExcelLeaveRow,
                          ExcelLeaveUpload, Holiday, Leave, LeaveDate)
from leave.views import LEDGER_FIELDS, _parse_workbook, _sync_balance
from projects.models import Label, Project
from timesheet.models import Timesheet, TimesheetEntry
from workspace.models import (Credential, CredentialPin, CredentialShare, Feedback,
                              Handover, Incident, Notification, Release)

HOLIDAYS = [("Makar Sankranti", 1, 14), ("Republic Day", 1, 26), ("Independence Day", 8, 15),
            ("Gandhi Jayanti", 10, 2), ("Christmas Day", 12, 25)]

POLICY = """1 Leave Entitlement
Every permanent employee earns 1.5 days of paid leave each month, 18 days a year.

2 Applying for Leave
Apply in eHR at least three working days before planned leave. For sickness, tell your manager by 10:00 the same day.

3 Half Days
A half day counts as 0.5 day of leave.

4 Working from Home
Agree work from home with your manager one day ahead. Punch in from eHR as usual.
"""


class Command(BaseCommand):
    help = "Fill the empty modules with sample data for a demo."

    def handle(self, *args, **options):
        self.today = timezone.localdate()
        self.people = {e.user.username: e for e in
                       Employee.objects.filter(is_deleted=False).select_related("user")}
        missing = {"admin", "priya", "arjun", "kavya", "rohan", "isha", "dev", "meera",
                   "kabir", "nisha", "vivek"} - set(self.people)
        if missing:
            self.stderr.write(f"Run seed and seed_demo first; missing: {sorted(missing)}")
            return
        for name, model, fill in [
            ("holidays", Holiday, self.holidays), ("assets", Asset, self.assets),
            ("incidents", Incident, self.incidents), ("handovers", Handover, self.handovers),
            ("feedback", Feedback, self.feedback), ("credentials", Credential, self.credentials),
            ("bank details", BankDetail, self.bank), ("labels", Label, self.labels),
            ("policies", PolicyDocument, self.policies), ("release notes", Release, self.release),
            ("timesheet entries", TimesheetEntry, self.timesheets),
            ("leave report", ExcelLeaveRow, self.leave_report),
        ]:
            if model.objects.exists():
                self.stdout.write(f"  {name}: already has data, left alone")
                continue
            with transaction.atomic():
                fill()
            self.stdout.write(f"  {name}: {model.objects.count()} added")
        self.technologies()
        self.transfers()
        self.punches()
        with transaction.atomic():
            self.staff()
        self.stdout.write(self.style.SUCCESS("Demo data ready."))

    def holidays(self):
        for year in (self.today.year, self.today.year + 1):
            for name, month, day in HOLIDAYS:
                Holiday.objects.create(name=name, date=date(year, month, day))

    def assets(self):
        shop, _ = Supplier.objects.get_or_create(
            name="Demo Tech Supplies", defaults={"email": "sales@example.com"})
        rows = [("Laptop", "Dell", "Latitude 5440", 68000, "kavya"),
                ("Laptop", "Apple", "MacBook Air M3", 104000, "isha"),
                ("Laptop", "Dell", "Latitude 5440", 68000, "rohan"),
                ("Monitor", "LG", "24MP400", 9800, "arjun"),
                ("Monitor", "LG", "24MP400", 9800, None),
                ("Keyboard", "Logitech", "MK270", 1900, None)]
        for number, (kind, maker, model_name, price, owner) in enumerate(rows, start=1):
            brand, _ = Brand.objects.get_or_create(name=maker)
            item, _ = Item.objects.get_or_create(name=kind)
            item.brands.add(brand)
            model, _ = AssetModel.objects.get_or_create(
                name=model_name, brand=brand, defaults={"item": item})
            Asset.objects.create(
                title=f"{maker} {model_name}", asset_code=f"AST-{number:03d}",
                serial_number=f"DEMO{number:05d}", brand=brand, item=item, model=model,
                supplier=shop, purchase_price=price, final_price=price, location="ahmedabad",
                purchase_date=self.today - timedelta(days=200),
                warranty_end_date=self.today + timedelta(days=530),
                assigned_to=self.people.get(owner), assigned_at=self.today if owner else None,
                status="inuse" if owner else "instock")

    def incidents(self):
        for who, category, severity, action, days, details in [
            ("rohan", "late_arrival", "low", "verbal_note", 3, "Arrived 50 minutes late."),
            ("dev", "forgot_punch_out", "low", "pending", 5, "No punch out was recorded."),
            ("kabir", "missed_deadline", "medium", "warning_issued", 9,
             "The test report was two days late."),
        ]:
            Incident.objects.create(
                employee=self.people[who], category=category, severity=severity,
                action_taken=action, details=details, added_by=self.people["admin"],
                date_of_incident=self.today - timedelta(days=days))

    def handovers(self):
        leaver = self.people["vivek"]
        if not leaver.notice_period_start_date:
            leaver.notice_period_start_date = self.today - timedelta(days=10)
            leaver.notice_period_end_date = self.today + timedelta(days=50)
            leaver.save(update_fields=["notice_period_start_date", "notice_period_end_date",
                                       "updatedAt"])
        project = Project.objects.filter(title="Marketing Website").first()
        for who, text, answer in [("dev", "Blog template and image sizes.", None),
                                  ("rohan", "Contact form and where the leads go.", "Accept")]:
            Handover.objects.create(
                employee=leaver, handover_to=self.people[who], project=project,
                title="Marketing Website", is_submit=True, ack_by_handover_emp=answer,
                accepted=bool(answer), pending=not answer, notes=json.dumps(
                    {"blocks": [{"key": "demo1", "text": text, "type": "unstyled", "depth": 0,
                                 "inlineStyleRanges": [], "entityRanges": [], "data": {}}],
                     "entityMap": {}}))

    def feedback(self):
        Feedback.objects.create(
            employee=self.people["kavya"], general_feedback="The new dashboard is easy to read.",
            wild_zone_idea="A monthly demo day.", shoutout="Meera, for careful testing.",
            improvements_osis="A reminder before the timesheet is due.")
        Feedback.objects.create(general_feedback="More quiet space in the office, please.")

    def credentials(self):
        for owner, title, kind, url in [
            ("admin", "Staging website", "website", "https://staging.example.com"),
            ("priya", "Project repository", "git", "https://git.example.com/portal")]:
            row = Credential.objects.create(
                title=title, type=kind, url=url, owner=self.people[owner],
                text=json.dumps({"title": title, "url": url, "username": "demo",
                                 "password": "not-a-real-password", "notes": "Sample only."}))
            CredentialPin.objects.create(credential=row, employee=self.people[owner])
            CredentialShare.objects.create(credential=row, employee=self.people["kavya"])

    def bank(self):
        for number, person in enumerate(self.people.values(), start=1):
            BankDetail.objects.create(
                employee=person, bank_name="Demo Bank", account_no=f"0000000{number:04d}",
                beneficiary_name=person.display_name or person.full_name,
                ifsc_code="DEMO0000001")

    def labels(self):
        for project in Project.objects.all():
            for name, colour in [("Bug", "#FF5555"), ("Feature", "#74ABA4")]:
                Label.objects.create(project=project, name=name, colour=colour)

    def policies(self):
        document = PolicyDocument.objects.create(
            title="Leave Policy (sample)", version=str(self.today.year),
            original_name="leave-policy-sample.txt", uploaded_by=self.people["admin"],
            file=ContentFile(POLICY.encode(), name="leave-policy-sample.txt"))
        ingest(document)

    def release(self):
        Release.objects.create(
            version="1.0", title="Welcome to eHR", release_date=self.today,
            features=["HR can approve timesheets", "Policy library for EVA"],
            bug_fixes=["Leave report upload works", "Handover answers are saved"])

    def timesheets(self):
        first = self.today.replace(day=1)
        last_month = first - timedelta(days=1)
        for who, status in [("kavya", "submitted"), ("rohan", "submitted"),
                            ("meera", "submitted"), ("arjun", "approved")]:
            person = self.people[who]
            sheet, made = Timesheet.objects.get_or_create(
                employee=person, year=last_month.year, month=last_month.month)
            if not made:
                continue
            link = person.project_memberships.first()
            for offset in range(10):
                day = last_month - timedelta(days=offset)
                if day.weekday() < 5:
                    TimesheetEntry.objects.create(
                        timesheet=sheet, date=day, hours=6 + offset % 3,
                        project=link.project if link else None, work_type="Development",
                        task_title=["Build screens", "Fix review comments",
                                    "Test the release"][offset % 3])
            sheet.status = status
            sheet.submitted_at = timezone.now() - timedelta(days=2)
            if status == "approved":
                sheet.reviewed_by, sheet.reviewed_at = self.people["admin"], timezone.now()
            sheet.save()

    def leave_report(self):
        from openpyxl import Workbook

        book = Workbook()
        book.active.append(["employee_code", "employee_name", "month", "year", *LEDGER_FIELDS])
        for index, person in enumerate(self.people.values()):
            opening, taken = index % 4, index % 3
            closing = opening + 1.5 - taken + (1 if index == 4 else 0)  # one that is wrong
            book.active.append([person.employee_code, person.display_name, self.today.month,
                                self.today.year, opening, taken, 1.5, 0, closing, 22])
        data = io.BytesIO()
        book.save(data)
        upload = ExcelLeaveUpload.objects.create(
            original_name="leave-report-sample.xlsx", uploaded_by=self.people["admin"],
            file=ContentFile(data.getvalue(), name="leave-report-sample.xlsx"))
        upload.row_count, _, _ = _parse_workbook(upload)
        upload.discrepancy_count = upload.discrepancies.count()
        upload.save()

    def technologies(self):
        for who, main, others in [("kavya", "React-4", "JavaScript-4,HTML/CSS-5"),
                                  ("rohan", "Django-3", "Python-3,PostgreSQL-2"),
                                  ("arjun", "Python-5", "Django-5,Docker-3")]:
            person = self.people[who]
            if not (person.technologies or person.primary_technology):
                person.primary_technology, person.technologies = main, others
                person.save(update_fields=["primary_technology", "technologies", "updatedAt"])

    def transfers(self):
        for giver, taker, title, status in [
            ("arjun", "rohan", "How the stock report is built", "requested"),
            ("priya", "kavya", "Payments API overview", "accepted"),
            ("meera", "kabir", "Release test checklist", "completed")]:
            KnowledgeTransfer.objects.get_or_create(
                title=title, from_employee=self.people[giver], to_employee=self.people[taker],
                defaults={"status": status, "summary": "Sample transfer for the demo."})

    def punches(self):
        for name in self.people:
            call_command("seed_punches", username=name, stdout=io.StringIO())
        start = timezone.make_aware(datetime.combine(self.today, time.min))
        came_in = max(timezone.now() - timedelta(hours=2), start)
        for name in ("priya", "rohan", "isha", "meera"):
            person = self.people[name]
            if not Punch.objects.filter(employee=person, punched_at__gte=start).exists():
                Punch.objects.create(employee=person, direction="in", punched_at=came_in,
                                     device_type="web")

    def staff(self):
        """Something on every page for each plain employee, only where it is missing."""
        holidays = set(Holiday.objects.values_list("date", flat=True))
        first = self.today.replace(day=1)
        next_month = (first + timedelta(days=32)).replace(day=1)
        last_month = first - timedelta(days=1)

        def workdays(start, end):
            days = (start + timedelta(days=n) for n in range((end - start).days))
            return [d for d in days if d.weekday() < 5 and d not in holidays]

        staff = [e for e in self.people.values() if e.role and e.role.only_employee_view]
        for number, person in enumerate(staff):
            leaves = Leave.objects.filter(employee=person, is_deleted=False)
            coming = workdays(self.today + timedelta(days=1), next_month)
            if coming and not leaves.filter(leave_status=STATUS_APPROVED, leave_date__gte=first,
                                            leave_date__lt=next_month).exists():
                self.leave(person, coming[-1 - number % len(coming)], STATUS_APPROVED,
                           "Year-end family trip")
            if not leaves.filter(leave_status=STATUS_REQUEST).exists():
                later = workdays(next_month + timedelta(days=5), next_month + timedelta(days=25))
                self.leave(person, later[number % len(later)], STATUS_REQUEST, "Personal work")
            recompute(person, financial_year_of(self.today))

            self.month_sheet(person, workdays(first, self.today)[-8:], "draft")
            self.month_sheet(person, workdays(last_month.replace(day=1), first)[-8:], "submitted")

            if not Asset.objects.filter(assigned_to=person).exists():
                sample = Asset.objects.filter(asset_code="AST-001").first()
                if sample:
                    Asset.objects.get_or_create(
                        asset_code=f"AST-E{person.id:03d}",
                        defaults=dict(
                            title=sample.title, serial_number=f"DEMOE{person.id:04d}",
                            brand=sample.brand, item=sample.item, model=sample.model,
                            supplier=sample.supplier, purchase_price=sample.purchase_price,
                            final_price=sample.final_price, location=sample.location,
                            purchase_date=sample.purchase_date,
                            warranty_end_date=sample.warranty_end_date,
                            assigned_to=person, assigned_at=self.today, status="inuse"))

            sample = Handover.objects.filter(employee=self.people["vivek"],
                                             is_deleted=False).first()
            if sample and not Handover.objects.filter(handover_to=person).exists():
                Handover.objects.create(
                    employee=sample.employee, handover_to=person, project=sample.project,
                    title=sample.title, notes=sample.notes, is_submit=True)

            if not KnowledgeTransfer.objects.filter(
                    to_employee=person, status__in=["requested", "accepted"]).exists():
                KnowledgeTransfer.objects.create(
                    from_employee=self.people["priya"], to_employee=person,
                    title="How we release to production", topic="Release process",
                    status="requested", summary="Sample transfer for the demo.")

            if not Notification.objects.filter(employee=person).exists():
                Notification.objects.create(
                    employee=person, title="Timesheet reminder",
                    body="Please submit this month's timesheet.", link="/timesheet")

    def leave(self, person, day, status, reason):
        leave = Leave.objects.create(employee=person, leave_date=day, to_date=day,
                                     reason=reason, leave_status=status)
        LeaveDate.objects.create(
            leave=leave, date=day, requested_leave_type=TYPE_FULLDAY,
            approved_leave_type=TYPE_FULLDAY if status == STATUS_APPROVED else None)
        if status == STATUS_APPROVED:
            _sync_balance(leave)

    def month_sheet(self, person, days, status):
        """Fill a month's sheet up to a few rows; a sheet already sent is left alone."""
        if not days:
            return
        sheet, made = Timesheet.objects.get_or_create(
            employee=person, year=days[0].year, month=days[0].month)
        if not made and (sheet.status != "draft" or sheet.entries.count() >= 5):
            return
        away = set(LeaveDate.objects.filter(
            leave__employee=person, leave__is_deleted=False,
            leave__leave_status=STATUS_APPROVED).values_list("date", flat=True))
        taken = set(sheet.entries.values_list("date", flat=True)) | away
        link = person.project_memberships.first()
        for number, day in enumerate(days):
            if day not in taken:
                TimesheetEntry.objects.create(
                    timesheet=sheet, date=day, hours=6 + number % 3,
                    project=link.project if link else None, work_type="Development",
                    task_title=["Build screens", "Fix review comments",
                                "Test the release"][number % 3])
        if made and status == "submitted":
            sheet.status, sheet.submitted_at = status, timezone.now() - timedelta(days=2)
            sheet.save()
