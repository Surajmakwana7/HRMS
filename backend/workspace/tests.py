from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import Employee, Role, User

from .models import Party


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


class VoteAccessTests(TestCase):
    def test_a_vote_needs_two_different_options(self):
        boss = self.client_for("boss", admin=True)
        for items in ({}, {"0": "  "}, [], ["Pizza"], ["Pizza", "pizza "]):
            res = boss.post("/api/party", {"title": "Lunch", "items": items}, format="json")
            self.assertEqual(res.status_code, 400)
        self.assertEqual(Party.objects.count(), 0)

    def client_for(self, name, admin=False, **flags):
        user = User.objects.create(username=name, email=f"{name}@example.com", is_admin=admin)
        Employee.objects.create(first_name=name, last_name="T", email=user.email, user=user,
                                role=Role.objects.create(name=name, **flags))
        client = APIClient()
        client.force_authenticate(user)
        return client

    def test_anyone_starts_and_votes_but_only_the_starter_or_an_admin_closes(self):
        vote = {"title": "Lunch", "items": ["Pizza", "Thali"]}
        staff, other = self.client_for("staff"), self.client_for("other")
        hr = self.client_for("hr", is_access_to_employee=True, is_access_to_settings=True)
        boss = self.client_for("admin", admin=True)
        superuser = self.client_for("super", is_super_role=True)

        for starter, closer in ((staff, staff), (staff, boss), (boss, superuser)):
            res = starter.post("/api/party", vote, format="json")
            self.assertEqual(res.status_code, 200)
            party = res.json()["party"]
            # Only one party may be open at a time.
            self.assertEqual(hr.post("/api/party", vote, format="json").status_code, 400)
            choice = {"party_id": party["id"], "item_id": party["items"][0]["id"]}
            self.assertEqual(other.post("/api/response-party", choice, format="json").status_code, 200)
            for client in (other, hr):
                self.assertFalse(client.get("/api/get-party").json()["can_close"])
                self.assertEqual(client.post("/api/close-party", {"id": party["id"]}, format="json").status_code, 403)
            self.assertTrue(Party.objects.get(pk=party["id"]).is_open)
            self.assertTrue(closer.get("/api/get-party").json()["can_close"])
            self.assertEqual(closer.post("/api/close-party", {"id": party["id"]}, format="json").status_code, 200)
            self.assertFalse(Party.objects.get(pk=party["id"]).is_open)

    def test_a_login_without_an_employee_cannot_start_a_vote(self):
        client = APIClient()
        client.force_authenticate(User.objects.create(username="ghost"))
        res = client.post("/api/party", {"title": "Lunch", "items": ["Pizza", "Thali"]}, format="json")
        self.assertEqual(res.status_code, 403)
