import json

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

    def test_holidays_screen_saves_a_year(self):
        self.assertIsNone(self.send("get", "get-holidays?year=2026")["data"]["id"])
        # Local midnight on the 25th, as the browser serialises it.
        rows = [{"id": "x1", "date": "2026-12-24T18:30:00.000Z", "description": "Christmas"},
                {"id": "x2", "date": "2026-08-15", "description": "Independence Day"}]
        self.send("post", "holidays", {"year": 2026, "holidays": json.dumps(rows)})
        data = self.send("get", "get-holidays?year=2026")["data"]
        self.assertEqual([(h["date"], h["description"]) for h in data["holidays"]],
                         [("2026-08-15", "Independence Day"), ("2026-12-25", "Christmas")])
        keep = [{**data["holidays"][1], "description": "Xmas"}]
        data = self.send("put", f"holidays/{data['id']}",
                         {"year": 2026, "holidays": json.dumps(keep)})["data"]
        self.assertEqual([h["description"] for h in data["holidays"]], ["Xmas"])
        self.send("post", "holidays", {"year": 2026, "holidays": "junk"}, expect=400)
