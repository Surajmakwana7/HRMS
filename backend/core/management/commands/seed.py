"""Minimal seed so the recovered UI can be driven end to end."""

from django.core.management.base import BaseCommand

from accounts.models import Company, Department, Employee, Role, User
from projects.models import Priority


class Command(BaseCommand):
    help = "Create a company, an admin role and an admin login."

    def add_arguments(self, parser):
        parser.add_argument("--username", default="admin")
        parser.add_argument("--password", default="admin12345")
        parser.add_argument("--email", default="admin@example.com")

    def handle(self, *args, **opts):
        _seed_priorities()
        _seed_locations()

        company = Company.objects.get(slug="ahmedabad")
        department, _ = Department.objects.get_or_create(name="Engineering",
                                                         defaults={"company": company})
        role, _ = Role.objects.get_or_create(
            name="Administrator",
            defaults=dict(
                is_super_role=True,
                is_access_to_dashboard=True, is_access_to_department=True,
                is_access_to_employee=True, is_access_to_incident=True,
                is_access_to_interview=True, is_access_to_project=True,
                is_access_to_roles=True,
            ),
        )

        user, created = User.objects.get_or_create(
            username=opts["username"],
            defaults={"email": opts["email"], "is_admin": True, "is_staff": True,
                      "is_superuser": True, "type": "admin", "is_submit": True},
        )
        user.set_password(opts["password"])
        user.save()

        Employee.objects.get_or_create(
            user=user,
            defaults=dict(
                company=company, department=department, role=role,
                employee_code="EMP001", first_name="Admin", last_name="User",
                display_name="Admin User", email=opts["email"],
            ),
        )

        verb = "Created" if created else "Updated"
        self.stdout.write(self.style.SUCCESS(
            f"{verb} {opts['username']} / {opts['password']}"))


# The Kanban hard-codes these ids, names and colours in `selectPriority`, and
# its quick-add posts `task_priority_id: 2`, so the rows must exist with
# exactly these primary keys.
PRIORITIES = [
    (1, "Low", "#74ABA4"),
    (2, "Medium", "#FFD873"),
    (3, "High", "#FF5555"),
    (4, "Critical", "#AB2E2E"),
]


# The employee form's location picker is hard-coded to these three slugs,
# and the party widget compares `company_id === "ahmedabad"`, so the rows
# must carry exactly these slugs.
LOCATIONS = [
    ("ahmedabad", "Ahmedabad"),
    ("rajkot", "Rajkot"),
    ("work_from_home", "Work From Home"),
]


def _seed_locations():
    for slug, name in LOCATIONS:
        Company.objects.update_or_create(slug=slug, defaults={"name": name})


def _seed_priorities():
    for pk, name, colour in PRIORITIES:
        Priority.objects.update_or_create(
            pk=pk, defaults={"name": name, "colour": colour, "position": pk})
