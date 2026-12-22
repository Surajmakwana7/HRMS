"""Reproduce the employee-view data captured from the reference account.

Mirrors the reference account: an employee whose role is
`only_employee_view`, five project memberships with the exact titles, roles
and statuses shown, "Lead Loser" as the working project, and one approved
leave in the current month so the dashboard's two cards read 5 and 1.
"""

from datetime import date, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import Company, Department, Employee, Role, User
from attendance.models import DIRECTION_IN, Punch, WorkingSession
from leave.models import STATUS_APPROVED, TYPE_FULLDAY, Leave, LeaveDate
from projects.models import Board, Project, ProjectEmployee

# Exactly what the reference "My Projects" table shows, in order.
PROJECTS = [
    ("Notetaker Tool", "in-progress"),
    ("SEO Portal", "in-progress"),
    ("Lead Loser", "in-progress"),
    ("Excitedly AI", "completed"),
    ("StormCanvas", "completed"),
]
WORKING_PROJECT = "Lead Loser"
ROLE_ON_PROJECT = "Intern"

# The reference project detail screen shows these two columns, both empty.
BOARDS = ["Backlog", "Completed"]


class Command(BaseCommand):
    help = "Seed the employee-view fixture (5 projects, 1 leave this month)."

    def add_arguments(self, parser):
        parser.add_argument("--username", default="suraj")
        parser.add_argument("--password", default="suraj@team1")
        parser.add_argument("--email", default="suraj@example.com")

    @transaction.atomic
    def handle(self, *args, **opts):
        company, _ = Company.objects.get_or_create(
            slug="ahmedabad", defaults={"name": "Ahmedabad"})
        department, _ = Department.objects.get_or_create(
            name="Engineering", defaults={"company": company})

        # `only_employee_view` is what gates the two dashboard cards.
        role, _ = Role.objects.get_or_create(
            name="Intern",
            defaults=dict(only_employee_view=True, is_access_to_project=False),
        )
        if not role.only_employee_view:
            role.only_employee_view = True
            role.save(update_fields=["only_employee_view", "updatedAt"])

        user, created = User.objects.get_or_create(
            username=opts["username"],
            defaults={"email": opts["email"], "type": "employee", "is_submit": True},
        )
        user.set_password(opts["password"])
        user.is_admin = False
        user.save()

        employee, _ = Employee.objects.get_or_create(
            user=user,
            defaults=dict(
                company=company, department=department, role=role,
                employee_code="EMP100", first_name="Suraj", last_name="Kumar",
                display_name="Suraj", email=opts["email"],
                personal_email=opts["email"],
                contact_number="+91 90000 00001",
                emergency_contact_number="+91 90000 00002",
                gender="male",
                date_of_birth=date(1998, 4, 12),
                employment_type="intern",
                date_of_joining=timezone.localdate() - timedelta(days=200),
                easy_time_id="9001",
            ),
        )
        if employee.role_id != role.id:
            employee.role = role
            employee.save(update_fields=["role", "updatedAt"])

        for title, status in PROJECTS:
            project, _ = Project.objects.get_or_create(
                title=title, defaults={"status": status, "created_by": employee})
            if project.status != status:
                project.status = status
                project.save(update_fields=["status", "updatedAt"])

            for position, name in enumerate(BOARDS):
                Board.objects.get_or_create(project=project, name=name,
                                            defaults={"position": position})

            ProjectEmployee.objects.get_or_create(
                project=project, employee=employee,
                defaults={"role": ROLE_ON_PROJECT})

        # One open session, so "Lead Loser" shows as the working project.
        working = Project.objects.get(title=WORKING_PROJECT)
        WorkingSession.objects.filter(employee=employee,
                                      ended_at__isnull=True).update(
            ended_at=timezone.now())
        WorkingSession.objects.create(employee=employee, project=working,
                                      started_at=timezone.now())

        # Punched in, so the header shows "Punch-Out" as in the reference.
        today_start = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)
        if not Punch.objects.filter(employee=employee,
                                    punched_at__gte=today_start).exists():
            Punch.objects.create(employee=employee, punched_at=timezone.now(),
                                 direction=DIRECTION_IN, device_type="web",
                                 emp_code=employee.easy_time_id)
        User.objects.filter(pk=user.pk).update(is_login=True)

        # One approved leave inside the current month -> the pink card reads 1.
        first_of_month = timezone.localdate().replace(day=1)
        leave_day = first_of_month + timedelta(days=min(9, timezone.localdate().day - 1))
        leave, made = Leave.objects.get_or_create(
            employee=employee, leave_date=leave_day,
            defaults={"to_date": leave_day, "reason": "Personal work",
                      "reason_type": "leave", "leave_status": STATUS_APPROVED},
        )
        if made:
            LeaveDate.objects.create(leave=leave, date=leave_day,
                                     requested_leave_type=TYPE_FULLDAY,
                                     approved_leave_type=TYPE_FULLDAY)

        verb = "Created" if created else "Updated"
        self.stdout.write(self.style.SUCCESS(
            f"{verb} {opts['username']} / {opts['password']} — "
            f"{len(PROJECTS)} projects, working on {WORKING_PROJECT}, "
            f"1 leave on {leave_day}"))
