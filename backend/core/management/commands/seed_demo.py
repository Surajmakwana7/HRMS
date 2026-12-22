"""Fill a development database with sample employees, projects and tasks.

Safe to run more than once: rows that already exist are left alone. All names
are fictional and every address is on example.com. Run `seed` first.
"""

from datetime import date, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import Company, Department, Employee, Role, User
from leave.models import (STATUS_APPROVED, STATUS_REQUEST, TYPE_FULLDAY, Leave,
                          LeaveDate)
from projects.models import (Board, Project, ProjectEmployee, Task,
                             TaskAssignment, TimeLog)

# username, first, last, gender, department, location, type, born, days employed
EMPLOYEES = [
    ("priya", "Priya", "Shah", "female", "Engineering", "ahmedabad", "permanent", date(1990, 3, 14), 1900),
    ("arjun", "Arjun", "Mehta", "male", "Engineering", "ahmedabad", "permanent", date(1994, 7, 22), 1100),
    ("kavya", "Kavya", "Nair", "female", "Engineering", "work_from_home", "permanent", date(1996, 11, 5), 640),
    ("rohan", "Rohan", "Desai", "male", "Engineering", "rajkot", "trainee", date(2001, 1, 30), 120),
    ("isha", "Isha", "Trivedi", "female", "Design", "ahmedabad", "permanent", date(1995, 12, 27), 820),
    ("dev", "Dev", "Pandya", "male", "Design", "rajkot", "intern", date(2002, 6, 9), 75),
    ("meera", "Meera", "Iyer", "female", "Quality Assurance", "ahmedabad", "permanent", date(1993, 9, 18), 980),
    ("kabir", "Kabir", "Khan", "male", "Quality Assurance", "work_from_home", "permanent", date(1997, 2, 11), 410),
    ("nisha", "Nisha", "Patel", "female", "Human Resources", "ahmedabad", "permanent", date(1991, 5, 3), 1500),
    ("vivek", "Vivek", "Joshi", "male", "Marketing", "ahmedabad", "apprenticeship", date(1999, 8, 25), 230),
]

# title, prefix, status, description, members (lead first), tasks per column
PROJECTS = [
    ("Customer Portal", "CP", "in-progress", "Self-service portal for customer accounts.",
     ["priya", "arjun", "kavya", "isha", "meera"],
     {"To Do": ["Add invoice download", "Write onboarding emails"],
      "In Progress": ["Build login screen", "Connect payments API"],
      "Done": ["Design wireframes", "Set up repository"]}),
    ("Mobile App Redesign", "MAR", "in-progress", "New look and navigation for the mobile app.",
     ["isha", "dev", "kavya", "kabir"],
     {"To Do": ["Dark mode colours", "Tablet layout"],
      "In Progress": ["Rebuild bottom navigation"],
      "Done": ["User interviews"]}),
    ("Inventory Tracker", "INV", "in-progress", "Stock levels and alerts across locations.",
     ["arjun", "rohan", "meera"],
     {"To Do": ["Low-stock email alert", "CSV import"],
      "In Progress": ["Stock movement report"],
      "Done": ["Database schema", "Barcode lookup"]}),
    ("Marketing Website", "WEB", "in-progress", "Public site with blog and lead forms.",
     ["vivek", "dev", "rohan"],
     {"To Do": ["Pricing page copy"],
      "In Progress": ["Blog template"],
      "Done": ["Contact form", "Home page"]}),
    ("Payroll Migration", "PAY", "completed", "Move payroll records to the new system.",
     ["priya", "nisha", "kabir"],
     {"To Do": [], "In Progress": [],
      "Done": ["Export old records", "Verify totals", "Switch over"]}),
]


class Command(BaseCommand):
    help = "Add sample employees, projects, tasks, time logs and leave."

    def add_arguments(self, parser):
        parser.add_argument("--password", default="demo12345")

    @transaction.atomic
    def handle(self, *args, **opts):
        today = timezone.localdate()
        people, new_people = self._employees(today, opts["password"])
        new_projects = self._projects(today, people)
        self._leave(today, people)
        self.stdout.write(self.style.SUCCESS(
            f"Added {new_people} employees and {new_projects} projects."))

    def _employees(self, today, password):
        role, _ = Role.objects.get_or_create(
            name="Employee", defaults={"only_employee_view": True})
        # The manager dropdowns list only people whose role grants project
        # access, so whoever leads a sample project needs such a role.
        lead_role, _ = Role.objects.get_or_create(
            name="Project Manager",
            defaults={"is_access_to_dashboard": True, "is_access_to_project": True})
        leads = {project[4][0] for project in PROJECTS}
        people, made = {}, 0
        for number, row in enumerate(EMPLOYEES, start=201):
            username, first, last, gender, dept, place, kind, born, days = row
            company = Company.objects.get(slug=place)
            department = Department.objects.filter(name=dept).first()
            if department is None:
                department = Department.objects.create(
                    name=dept, company=Company.objects.get(slug="ahmedabad"))
            email = f"{username}@example.com"
            user, created = User.objects.get_or_create(
                username=username,
                defaults={"email": email, "type": "employee", "is_submit": True})
            if created:
                user.set_password(password)
                user.save()
            people[username], fresh = Employee.objects.get_or_create(
                user=user,
                defaults=dict(
                    company=company, department=department,
                    role=lead_role if username in leads else role,
                    employee_code=f"EMP{number}", first_name=first, last_name=last,
                    display_name=f"{first} {last}", email=email, personal_email=email,
                    contact_number=f"+91 90000 00{number}", gender=gender,
                    date_of_birth=born, employment_type=kind,
                    date_of_joining=today - timedelta(days=days),
                    easy_time_id=str(9000 + number)))
            made += fresh
            if username in leads and people[username].role_id == role.id:
                people[username].role = lead_role
                people[username].save(update_fields=["role", "updatedAt"])
        return people, made

    def _projects(self, today, people):
        made = 0
        for title, prefix, status, about, names, columns in PROJECTS:
            if Project.objects.filter(title=title).exists():
                continue
            made += 1
            team = [people[name] for name in names]
            lead = team[0]
            project = Project.objects.create(
                title=title, prefix=prefix, status=status, description=about,
                owner=lead, created_by=lead)
            for person in team:
                is_lead = person == lead
                ProjectEmployee.objects.create(
                    project=project, employee=person,
                    role="Team Lead" if is_lead else "Member",
                    senior=None if is_lead else lead)

            count = 0
            for position, (column, titles) in enumerate(columns.items()):
                board = Board.objects.create(project=project, name=column,
                                             position=position)
                for index, task_title in enumerate(titles):
                    person = team[count % len(team)]
                    done = column == "Done"
                    task = Task.objects.create(
                        board=board, project=project, title=task_title,
                        position=index, priority_id=count % 4 + 1, assigned_by=lead,
                        due_date=today + timedelta(days=-3 if done else 4 + count),
                        task_time=240, is_completed=done)
                    TaskAssignment.objects.create(task=task, employee=person)
                    if column != "To Do":
                        TimeLog.objects.create(
                            employee=person, project=project, task=task,
                            date=today - timedelta(days=count % 5 + 1),
                            minutes=90 + 30 * count, note=f"Worked on: {task_title}")
                    count += 1
        return made

    def _leave(self, today, people):
        for name, offset, status, reason in [
            ("kavya", 0, STATUS_APPROVED, "Family function"),
            ("kabir", 1, STATUS_APPROVED, "Medical appointment"),
            ("arjun", 7, STATUS_REQUEST, "Personal work"),
        ]:
            # One sample per person, however often or on whatever day this runs.
            if Leave.objects.filter(employee=people[name]).exists():
                continue
            day = today + timedelta(days=offset)
            leave = Leave.objects.create(
                employee=people[name], leave_date=day, to_date=day,
                reason=reason, leave_status=status)
            LeaveDate.objects.create(
                leave=leave, date=day, requested_leave_type=TYPE_FULLDAY,
                approved_leave_type=TYPE_FULLDAY if status == STATUS_APPROVED else None)
