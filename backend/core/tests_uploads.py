"""Every upload, end to end: send the file the way its screen does, then read
the screen's own list back and check the file is there."""

import io
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from accounts.models import Employee, Role, User
from projects.models import Board, Project, ProjectEmployee, Task


def pdf(name="file.pdf"):
    return SimpleUploadedFile(name, b"%PDF-1.4 test", content_type="application/pdf")


def png(name="photo.png"):
    data = io.BytesIO()
    Image.new("RGB", (2, 2)).save(data, "PNG")
    return SimpleUploadedFile(name, data.getvalue(), content_type="image/png")


class UploadTests(TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        media = override_settings(MEDIA_ROOT=folder.name)
        media.enable()
        self.addCleanup(media.disable)

        # Accounts without an employee, so user ids and employee ids differ.
        for n in range(3):
            User.objects.create(username=f"spare{n}", email=f"spare{n}@example.com")
        self.hr = self.person("hr", is_access_to_employee=True, is_access_to_project=True,
                              is_access_to_interview=True)
        self.staff = self.person("staff")
        self.other = self.person("other")
        for n in range(4):
            self.person(f"extra{n}")
        self.project = Project.objects.create(title="Portal")
        ProjectEmployee.objects.create(project=self.project, employee=self.staff)
        board = Board.objects.create(project=self.project, name="To Do")
        self.task = Task.objects.create(board=board, project=self.project, title="Fix")

    def person(self, name, **flags):
        user = User.objects.create(username=name, email=f"{name}@example.com")
        return Employee.objects.create(first_name=name, last_name="Test", email=user.email,
                                       user=user, role=Role.objects.create(name=name, **flags))

    def call(self, who, method, path, data=None, form=True, expect=200):
        client = APIClient()
        client.force_authenticate(who.user)
        response = getattr(client, method)(f"/api/{path}", data,
                                           format="multipart" if form else "json")
        self.assertEqual(response.status_code, expect, response.content[:300])
        return response.json()

    # ---------------------------------------------------------- documents
    def document(self, who, target, slot="aadhar_card", expect=200):
        return self.call(who, "post", f"document-upload/{slot}/{target.id}",
                         {"document": pdf()}, expect=expect)

    def slot(self, target):
        return self.call(self.hr, "get", f"document/{target.id}")["document"]["aadhar_card_url"]

    def test_hr_files_a_document_for_the_right_person(self):
        self.document(self.hr, self.staff)
        self.assertTrue(self.slot(self.staff))
        self.assertIsNone(self.slot(self.other))

    def test_own_document_shows_once_filed_and_is_then_locked(self):
        self.document(self.staff, self.staff)
        self.assertTrue(self.slot(self.staff))
        self.document(self.staff, self.staff, expect=403)
        self.document(self.hr, self.staff)

    def test_nobody_files_a_colleagues_document(self):
        self.document(self.staff, self.other, expect=403)
        self.assertIsNone(self.slot(self.other))

    # -------------------------------------------------------------- photo
    def test_photo(self):
        self.call(self.staff, "put", f"upload-image/{self.staff.id}", {"image": png()})
        self.staff.refresh_from_db()
        self.assertTrue(self.staff.image)
        self.call(self.staff, "put", f"upload-image/{self.other.id}", {"image": png()},
                  expect=403)
        self.call(self.staff, "put", f"upload-image/{self.staff.id}", {"image": pdf()},
                  expect=400)

    # ------------------------------------------------------ logo and CV
    def test_project_logo(self):
        sent = self.call(self.hr, "post", "upload-logo/", {"logo": png("logo.png")})
        saved = self.call(self.hr, "put", f"project/{self.project.id}",
                          {"logo": "logo.png"}, form=False)
        self.assertEqual(saved["project"]["logo_url"], sent["logoUrl"])

    def test_cv_is_kept_with_the_candidate(self):
        sent = self.call(self.hr, "post", "uploadCV", {"document": pdf("cy.pdf")})
        name = sent["cv_location"].split("/")[1]
        body = {"name": "Cy", "email": "c@example.com", "interview_date": "2030-01-01",
                "status": "Shortlisted"}
        row = self.call(self.hr, "post", "create-interview", {**body, "cv": name},
                        form=False)["interview"]
        self.assertEqual(row["cv_url"], sent["logoUrl"])
        # Saving again without a new file sends null and keeps the old one.
        row = self.call(self.hr, "put", f"update-interview/{row['id']}", {**body, "cv": None},
                        form=False)["interview"]
        self.assertEqual(row["cv_url"], sent["logoUrl"])

    # ----------------------------------------------------------- comments
    def comment_names(self):
        rows = self.call(self.staff, "get",
                         f"task-actions?task_id={self.task.id}&project_id={self.project.id}")
        entry = next(r for r in rows["actions"] if r.get("comment_file") is not None)
        return sorted(name.split("/")[-1] for name in entry["comment_file"])

    def test_comment_attachments_survive_an_edit(self):
        made = self.call(self.staff, "post", "task-comment", {
            "task_id": self.task.id, "comment": "see files",
            "comment_file": [png("a.png"), png("b.png"), png("c.png")]})["action"]
        path = f"task-comment/{made['id']}"
        # FormData turns the kept list into one comma-joined value.
        self.call(self.staff, "put", path, {
            "comment": "edited", "old_comment_file": ",".join(made["comment_file"][:2]),
            "comment_file": [png("d.png")]})
        self.assertEqual(self.comment_names(), ["a.png", "b.png", "d.png"])
        self.call(self.staff, "put", path, {"comment": "none", "old_comment_file": ""})
        self.assertEqual(self.comment_names(), [])

    # ------------------------------------------------- the other screens
    def test_task_file(self):
        self.call(self.staff, "put", f"task-file/{self.task.id}", {"file": pdf()})
        self.assertEqual(self.task.files.count(), 1)

    def test_credential_file(self):
        self.call(self.staff, "post", "create-credential/", {
            "title": "Server", "type": "other", "text": "{}", "credential_file": pdf()})
        rows = self.call(self.staff, "get", "get-credential/")["rows"]
        self.assertEqual(len(rows[0]["credential_file_url"]), 1)

    def test_knowledge_transfer_file(self):
        self.call(self.staff, "post", "knowledge-transfer", {
            "to_employee_id": self.other.id, "title": "Billing", "kt_file": pdf()})
        row = self.call(self.other, "get", "knowledge-transfer/")["rows"][0]
        detail = self.call(self.other, "get", f"knowledge-transfer/{row['id']}")
        self.assertIn("file_url", str(detail))

    def test_handover_file(self):
        self.call(self.staff, "post", f"create_handover_emp_notes/{self.staff.user_id}", {
            "project_id": self.project.id, "handover_employee_id": self.other.id,
            "notes": "{}", "task_files": pdf()})
        rows = self.call(self.other, "get", f"get_handover_emp_list/{self.other.id}")["rows"]
        self.assertEqual(len(rows[0]["path_url"]), 1)
