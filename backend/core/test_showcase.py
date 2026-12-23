"""The screens that were half connected: leave report, incidents, handover, activity."""

import io

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase, override_settings
from openpyxl import Workbook
from rest_framework.test import APIClient

from accounts.models import Employee
from leave.models import ExcelLeaveRow
from projects.models import Project
from workspace.models import ActionLog, Handover, Incident

import tempfile


@override_settings(MEDIA_ROOT=tempfile.mkdtemp())
class ShowcaseTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        out = io.StringIO()
        call_command("seed", username="admin", password="x", email="a@example.com", stdout=out)
        call_command("seed_demo", stdout=out)

    def client_for(self, username):
        client = APIClient()
        client.force_authenticate(Employee.objects.get(user__username=username).user)
        return client

    def test_seed_twice_adds_nothing(self):
        call_command("seed_showcase", stdout=io.StringIO())
        before = Incident.objects.count(), Handover.objects.count(), ExcelLeaveRow.objects.count()
        call_command("seed_showcase", stdout=io.StringIO())
        self.assertEqual(before, (Incident.objects.count(), Handover.objects.count(),
                                  ExcelLeaveRow.objects.count()))
        self.assertTrue(all(before))

    def upload(self, client, *rows):
        book = Workbook()
        book.active.append(["employee_code", "month", "year", "prev_leave_balance",
                            "leave_taken", "paid_leave", "leave_balance"])
        for row in rows:
            book.active.append(row)
        data = io.BytesIO()
        book.save(data)
        return client.post("/api/excel-leave/upload",
                           {"file": SimpleUploadedFile("a.xlsx", data.getvalue())})

    def test_leave_report_import(self):
        admin = self.client_for("admin")
        rows = ["EMP203", 11, 2026, 2, 1, 1.5, 2.5], ["EMP204", 11, 2026, 2, 1, 1.5, 9], \
            ["NOPE", 11, 2026, 0, 0, 0, 0]
        body = self.upload(admin, *rows).json()
        self.assertEqual(body["summary"], {
            "status": "partial", "financialYear": "2026-27", "monthsImported": 2,
            "skippedCount": 0, "discrepancyCount": 1, "errorCount": 1})
        self.assertEqual(self.upload(admin, *rows[:2]).json()["summary"]["skippedCount"], 2)
        listed = admin.get("/api/excel-leave", {"month": 11, "year": 2026}).json()["data"]
        self.assertEqual(len(listed), 2)
        flagged = admin.get("/api/excel-leave/discrepancies", {"resolved": "false"}).json()["data"]
        self.assertEqual((flagged[0]["excel_value"], flagged[0]["db_value"]), ("9", "2.5"))
        self.assertEqual(self.upload(self.client_for("kavya"), *rows).status_code, 403)

    def test_incident_round_trip(self):
        admin = self.client_for("admin")
        rohan = Employee.objects.get(user__username="rohan")
        made = admin.post("/api/incident", {
            "employee_id": rohan.id, "date_of_incident": "2026-12-01", "details": "Late",
            "Category": "late_arrival", "Severity": "high", "action_taken": "pending",
            "is_deleted": False, "deleted_by": None}, format="json").json()["incident"]
        admin.put(f"/api/update-incident/{made['id']}", {"Severity": "low"}, format="json")
        row = admin.get(f"/api/get-incident/{rohan.id}").json()["data"][0]
        self.assertEqual((row["Category"], row["Severity"]), ("late_arrival", "low"))
        self.assertEqual(row["addedBy"]["first_name"], "Admin")
        self.assertEqual(len(admin.get("/api/get-all-incidents").json()["data"]), 1)
        self.assertEqual(self.client_for("kavya").get(f"/api/get-incident/{rohan.id}").status_code,
                         403)

    def test_handover_is_answered_by_the_receiver(self):
        giver, taker = self.client_for("vivek"), self.client_for("dev")
        dev = Employee.objects.get(user__username="dev")
        project = Project.objects.get(title="Marketing Website")
        payload = {"project_id": project.id, "handover_employee_id": dev.id, "notes": "{}",
                   "is_submit": "true", "task_files": SimpleUploadedFile("a.txt", b"hi")}
        giver.post("/api/create_handover_emp_notes/999", payload)
        row = taker.get(f"/api/get_handover_emp_list/{dev.id}").json()["rows"][0]
        self.assertEqual(row["project"]["title"], "Marketing Website")
        self.assertIsNone(row["ack_by_handover_emp"])
        self.assertEqual(len(row["path_url"]), 1)
        answer = {"ack_by_handover_emp": "Accept"}
        url = f"/api/create_handover_emp_notes/{row['id']}"
        self.assertEqual(giver.post(url, answer, format="json").status_code, 403)
        self.assertEqual(self.client_for("kavya").post(url, answer, format="json").status_code, 404)
        self.assertEqual(taker.post(url, answer, format="json").status_code, 200)
        self.assertEqual(Handover.objects.get().ack_by_handover_emp, "Accept")

    def test_changes_are_logged_without_their_content(self):
        client = APIClient()
        token = client.post("/api/login", {"loginOremail": "admin", "password": "x"},
                            format="json").json()["token"]
        client.credentials(HTTP_AUTHORIZATION=token)
        client.post("/api/brand", {"name": "Acme"}, format="json")
        client.post("/api/login", {"loginOremail": "admin", "password": "wrong"}, format="json")
        self.assertEqual(sorted(ActionLog.objects.values_list("action", "entity",
                                                             "employee__user__username")),
                         [("create", "brand", "admin"), ("login", "session", "admin")])
