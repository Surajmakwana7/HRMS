from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import Employee, User


class ScreenPayloadTests(TestCase):
    def setUp(self):
        self.user = User.objects.create(username="admin", is_admin=True)
        self.me = Employee.objects.create(first_name="Ada", last_name="Ray", user=self.user)

    def send(self, method, path, data=None, fmt="json", expect=200):
        client = APIClient()
        client.force_authenticate(self.user)
        args = {} if method == "get" else {"format": fmt}
        response = getattr(client, method)(f"/api/{path}", data, **args)
        self.assertEqual(response.status_code, expect, response.content[:300])
        return response.json()

    def test_feedback(self):
        text = {"general_feedback": "good", "wild_zone_idea": "w",
                "improvements_osis": "i", "shoutout": "s"}
        self.send("post", "create-feedback", text)
        self.send("post", "create-feedback", {**text, "employee_id": self.me.id})
        self.send("post", "send-bug-or-suggetions", {"text": "broken"})
        rows = self.send("get", "get-feedback")["feedback"]["rows"]
        self.assertEqual(rows[0]["general_feedback"], "broken")
        self.assertEqual((rows[1]["employee"]["first_name"], rows[1]["shoutout"]), ("Ada", "s"))
        self.assertEqual(rows[2]["employee"], "Anonymous")
        self.send("post", "read-feedback")
        self.assertEqual(self.send("get", "get-feedback-count")["count"], 0)

    def test_reminder_reaches_the_bell_and_can_be_deleted(self):
        self.send("post", "send-notification-to-employee",
                  {"employee_id": [{"id": self.me.id, "employee_name": "Ada"}]})
        body = self.send("get", "get-all-notification/")
        row = body["all_notification"]["rows"][0]
        self.assertTrue(row["notification"] and body["unread_notification"] == 1)
        self.send("delete", "delete-notification/", {"id": [row["id"]]})
        self.assertEqual(self.send("get", "get-all-notification/")["count"], 0)

    def test_announcement_bulk_delete(self):
        ids = [self.send("post", "publicAnnouncement", {"title": t, "description": "d"})
               ["announcement"]["id"] for t in "ab"]
        self.send("delete", "publicAnnouncement", {"id": ids})
        self.assertEqual(self.send("get", "get-publicAnnouncement/")["count"], 0)
