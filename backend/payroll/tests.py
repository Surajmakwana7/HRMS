"""Replacing a salary slip must never lose the one already shared."""

import tempfile
from unittest import mock

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import Employee, Role, User

from .models import SalarySlip, private_storage


class SalarySlipTests(TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        patch = mock.patch.object(private_storage, "_location", folder.name)
        patch.start()
        self.addCleanup(patch.stop)
        for name in ("base_location", "location"):  # cached on first use
            private_storage.__dict__.pop(name, None)
            self.addCleanup(private_storage.__dict__.pop, name, None)
        self.hr = self.person("hr", is_access_to_employee=True)
        self.staff = self.person("staff")
        self.other = self.person("other")

    def person(self, name, **flags):
        user = User.objects.create(username=name, email=f"{name}@example.com")
        return Employee.objects.create(first_name=name, last_name="Test", email=user.email,
                                       user=user, role=Role.objects.create(name=name, **flags))

    def client_for(self, who):
        client = APIClient()
        client.force_authenticate(who.user)
        return client

    def publish(self, content, **extra):
        return self.client_for(self.hr).post("/api/salary-slip", {
            "employee_id": self.staff.id, "month": 3, "year": 2031,
            "salary_slip": SimpleUploadedFile("march.pdf", content), **extra})

    def download(self, who):
        slip = SalarySlip.objects.get()
        return self.client_for(who).get(f"/api/salary-slip-download/{slip.id}")

    def test_a_bad_amount_keeps_the_old_file(self):
        self.assertEqual(self.publish(b"first").status_code, 200)
        self.assertFalse(self.publish(b"second", net_pay="abc").json()["status"])
        self.assertEqual(b"".join(self.download(self.staff).streaming_content), b"first")

    def test_only_the_owner_and_hr_can_download(self):
        self.publish(b"first")
        self.assertEqual(self.download(self.staff).status_code, 200)
        self.assertEqual(self.download(self.hr).status_code, 200)
        self.assertFalse(hasattr(self.download(self.other), "streaming_content"))
