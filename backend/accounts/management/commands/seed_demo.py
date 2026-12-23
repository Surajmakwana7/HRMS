"""Top the demo database up to something that looks like a real company.

Idempotent and additive: it never touches the accounts the tests rely on
(admin id 1, suraj id 4), and skips anybody it has already created, so
running it twice changes nothing.

    manage.py seed_demo
    manage.py seed_demo --status     # what the demo currently holds
"""
import random
from datetime import date, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import Department, Employee, Role, User
from workspace.models import Announcement

PEOPLE = [
    ("Priya", "Sharma", "Engineering", "Engineer", "Django",
     ["Python-5", "Django-5", "PostgreSQL-4", "REST API-4", "Git-5"]),
    ("Arjun", "Mehta", "Engineering", "Engineer", "MERN",
     ["JavaScript-5", "React-5", "Node.js-4", "MongoDB-3", "Git-4"]),
    ("Neha", "Patel", "QA", "Engineer", "QA",
     ["Selenium-4", "Playwright-5", "Postman-4", "Jira-5"]),
    ("Rohit", "Desai", "Engineering", "Engineer", "DevOps",
     ["Docker-5", "Kubernetes-4", "AWS-4", "Terraform-3", "Linux-5"]),
    ("Ananya", "Iyer", "Engineering", "Engineer", "MERN",
     ["TypeScript-5", "React-4", "Next.js-4", "GraphQL-3", "Git-4"]),
    ("Vikram", "Joshi", "Engineering", "Engineer", "Mobile",
     ["Flutter-5", "Dart-5", "Firebase-4", "REST API-3"]),
    ("Sneha", "Kulkarni", "QA", "Intern", "QA",
     ["Selenium-2", "Postman-3", "Jira-2"]),
    ("Karan", "Shah", "Engineering", "Intern", "Django",
     ["Python-3", "Django-2", "Git-3"]),
]


class Command(BaseCommand):
    help = "Seed believable demo data. Safe to run repeatedly."

    def add_arguments(self, parser):
        parser.add_argument("--status", action="store_true")

    def handle(self, *args, **options):
        if options["status"]:
            return self.report()

        random.seed(7)
        today = timezone.localdate()

        departments = {name: Department.objects.get_or_create(name=name)[0]
                       for name in {p[2] for p in PEOPLE}}
        roles = {name: Role.objects.get_or_create(name=name)[0]
                 for name in {p[3] for p in PEOPLE}}

        made = 0
        for index, (first, last, dept, role, primary, stack) in enumerate(PEOPLE):
            username = f"{first.lower()}.{last.lower()}"
            if Employee.objects.filter(email=f"{username}@birajtech.com").exists():
                continue
            with transaction.atomic():
                user = User.objects.create(
                    username=username, email=f"{username}@birajtech.com",
                    is_active=True)
                user.set_password("Demo@2026")
                user.save()
                Employee.objects.create(
                    user=user, first_name=first, last_name=last,
                    display_name=first, email=f"{username}@birajtech.com",
                    employee_code=f"EMP{200 + index}",
                    department=departments[dept], role=roles[role],
                    date_of_birth=date(1994 + index % 6, (index % 12) + 1,
                                       (index % 27) + 1),
                    date_of_joining=today - timedelta(days=200 + index * 90),
                    contact_number=f"98{random.randint(10000000, 99999999)}",
                    employment_type="full_time",
                    technologies=",".join(stack),
                    primary_technology=f"{primary}-{random.randint(3, 5)}",
                )
            made += 1
        self.stdout.write(f"  employees created: {made}")

        self.seed_attendance(today)

        if not Announcement.objects.filter(is_deleted=False).exists():
            Announcement.objects.create(
                title="Office closed for Christmas",
                description=("The Ahmedabad office is closed on Friday 25 December. "
                             "Normal hours resume on Monday 28 December."),
                is_deleted=False)
            self.stdout.write("  announcement added")

        self.report()

    def seed_attendance(self, today):
        """Punches for the last eight weeks, so the graphs have something.

        Only fills days an employee has no punch on, so re-running neither
        duplicates a day nor overwrites a real one.
        """
        from attendance.models import Punch
        from leave.models import Holiday, LeaveDate

        holidays = set(Holiday.objects.filter(is_active=True)
                       .values_list("date", flat=True))
        made = 0
        for employee in Employee.objects.filter(is_deleted=False):
            on_leave = set(LeaveDate.objects.filter(leave__employee=employee)
                           .values_list("date", flat=True))
            existing = set(Punch.objects.filter(employee=employee)
                           .values_list("punched_at__date", flat=True))
            for back in range(1, 57):
                day = today - timedelta(days=back)
                if (day.weekday() >= 5 or day in holidays
                        or day in on_leave or day in existing):
                    continue
                # A normal day: in around 09:45, lunch, out around 18:50.
                start = random.randint(9 * 60 + 25, 10 * 60 + 10)
                lunch = random.randint(13 * 60 + 25, 13 * 60 + 45)
                back_from_lunch = lunch + random.randint(35, 55)
                end = random.randint(18 * 60 + 30, 19 * 60 + 20)
                for minutes, direction in ((start, "in"), (lunch, "out"),
                                           (back_from_lunch, "in"), (end, "out")):
                    Punch.objects.create(
                        employee=employee, direction=direction,
                        emp_code=employee.easy_time_id or employee.employee_code,
                        device_type="biometric",
                        punched_at=timezone.make_aware(
                            timezone.datetime.combine(day, timezone.datetime.min.time())
                            + timedelta(minutes=minutes)))
                    made += 1
        self.stdout.write(f"  punches created: {made}")

    def report(self):
        from leave.models import Holiday, Leave
        from projects.models import Project, Task
        from recruitment.models import Interview
        from workspace.models import Credential

        rows = [
            ("employees", Employee.objects.filter(is_deleted=False).count()),
            ("departments", Department.objects.count()),
            ("roles", Role.objects.count()),
            ("projects", Project.objects.filter(is_active=True).count()),
            ("tasks", Task.objects.filter(is_archive=False).count()),
            ("leaves", Leave.objects.filter(is_deleted=False).count()),
            ("holidays 2026", Holiday.objects.filter(date__year=2026, is_active=True).count()),
            ("credentials", Credential.objects.filter(is_deleted=False).count()),
            ("interviews", Interview.objects.filter(is_deleted=False).count()),
            ("announcements", Announcement.objects.filter(is_deleted=False).count()),
        ]
        self.stdout.write("\n  demo dataset")
        for label, count in rows:
            self.stdout.write(f"    {label:16} {count}")
