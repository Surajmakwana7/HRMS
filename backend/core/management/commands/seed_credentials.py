import json

from django.core.management.base import BaseCommand

from accounts.models import Employee
from projects.models import Project
from workspace.models import Credential, CredentialShare


class Command(BaseCommand):
    help = "Seed a small credential vault for the demo accounts."

    def handle(self, *args, **options):
        suraj = Employee.objects.filter(user__username="suraj").first()
        admin = Employee.objects.filter(user__username="admin").first()
        if suraj is None or admin is None:
            self.stderr.write("seed the demo employees first")
            return

        project = Project.objects.filter(is_archive=False).first()

        def make(owner, title, ctype, fields, url="", host="", project=None):
            fields = {"title": title, **fields}
            return Credential.objects.create(
                title=title, type=ctype, text=json.dumps(fields),
                url=url, host=host, owner=owner, project=project)

        suraj_rows = [
            make(suraj, "Staging database", "database",
                 {"host": "db-staging.internal", "port": "5432",
                  "username": "surhrms_app", "password": "st4ging-only",
                  "notes": "Read-write on the staging schema."},
                 host="db-staging.internal", project=project),
            make(suraj, "Company GitHub", "git",
                 {"repo": "https://github.com/example/surhrms",
                  "username": "suraj-dev", "token": "ghp_exampletoken0000",
                  "notes": "Personal access token, expires each quarter."},
                 url="https://github.com/example/surhrms"),
            make(suraj, "Design handoff board", "website",
                 {"url": "https://design.example.com",
                  "username": "suraj@example.com", "password": "d3sign-board",
                  "notes": ""},
                 url="https://design.example.com"),
        ]

        admin_rows = [
            make(admin, "Payroll portal", "website",
                 {"url": "https://payroll.example.com",
                  "username": "finance@example.com", "password": "p4yroll-admin",
                  "notes": "Finance only."},
                 url="https://payroll.example.com"),
            make(admin, "Production server", "server",
                 {"host": "10.0.0.12", "port": "22", "username": "deploy",
                  "password": "pr0d-deploy", "notes": "Jump host."},
                 host="10.0.0.12"),
        ]

        # One of the admin's credentials is shared with Suraj, so the
        # "Shared Credentials" tab has something real in it.
        CredentialShare.objects.update_or_create(
            credential=admin_rows[1], employee=suraj, defaults={"can_edit": False})

        self.stdout.write(
            f"seeded {len(suraj_rows)} for suraj, {len(admin_rows)} for admin, 1 share")
