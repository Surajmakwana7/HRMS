from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User


class InterviewDialogTests(TestCase):
    def test_optional_boxes_left_empty(self):
        client = APIClient()
        client.force_authenticate(User.objects.create(username="admin", is_admin=True))
        response = client.post("/api/create-interview", {
            "name": "Cy", "email": "c@example.com", "cv": None, "interview_time": "10:00 AM",
            "interview_date": "2026-12-25", "mode_of_interview": "online", "review": None,
            "mode_of_interview_details": None, "notice_period": None, "current_company": None,
            "reason_for_leaving": None, "last_ctc_revision_date": None,
            "status": "Shortlisted"}, format="json")
        self.assertEqual(response.status_code, 200, response.content)
