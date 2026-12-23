"""The payloads the department, role and employee screens really send."""

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import Department, Employee, Role, User


class ScreenPayloadTests(TestCase):
    def setUp(self):
        # An extra login first, so user ids and employee ids differ.
        User.objects.create(username="spare")
        self.admin = User.objects.create(username="admin", is_admin=True)
        Employee.objects.create(first_name="Ada", user=self.admin)
        self.staff = User.objects.create(username="staff")
        self.person = Employee.objects.create(first_name="Bo", user=self.staff)

    def send(self, method, path, data=None, who=None, expect=200):
        client = APIClient()
        client.force_authenticate(who or self.admin)
        response = getattr(client, method)(f"/api/{path}", data, format="json")
        self.assertEqual(response.status_code, expect, response.content[:300])
        return response.json()

    def test_department_screen(self):
        row = self.send("post", "department", {
            "department_name": "Design", "description": "d",
            "is_technical_department": True})["department"]
        self.assertEqual((row["name"], row["description"], row["is_technical_department"]),
                         ("Design", "d", True))
        self.send("post", "department", {"description": "no name"}, expect=400)
        self.assertEqual(self.send("delete", "department", {"id": [row["id"]]})["deleted_id"],
                         [row["id"]])
        self.assertFalse(Department.objects.get(pk=row["id"]).is_active)

    def test_role_screen(self):
        top = self.send("post", "role", {"role_name": "Lead", "parent_id": None,
                                         "is_access_to_settings": True})["add_role"][0]
        kid = self.send("post", "role", {"role_name": "Dev", "parent_id": top["id"]})["role"]
        self.assertTrue(top["is_access_to_settings"])
        self.assertEqual(kid["parent"]["role_name"], "Lead")
        self.person.role_id = top["id"]
        self.person.save()
        user = self.send("get", "getuser", who=self.staff)["user"]
        self.assertEqual((user["is_access_to_settings"], user["is_access_to_leaveDetails"],
                          user["role_name"]), (True, False, "Lead"))
        self.send("delete", "role", {"id": [kid["id"]]})
        self.assertFalse(Role.objects.get(pk=kid["id"]).is_active)

    def test_account_flags(self):
        path = f"user-flag-manage/{self.person.id}"
        self.send("put", path, {"is_active": "1", "company_left_date": "2026-12-20"})
        self.staff.refresh_from_db()
        self.person.refresh_from_db()
        self.assertFalse(self.staff.is_active or self.person.is_active)
        self.send("put", path, {"is_active": "0"})
        self.staff.refresh_from_db()
        self.assertTrue(self.staff.is_active)
        self.send("put", path, {"is_active": "1"}, who=self.staff, expect=403)
        self.send("put", path, {"type": "admin"}, who=self.staff, expect=403)

    def test_add_employee_keeps_the_whole_form(self):
        self.send("post", "user", {
            "username": "new", "password": "password1", "first_name": "New",
            "contact_number": "99", "date_of_joining": "2026-01-05",
            "gender": "", "completion_date": None, "company_id": ""})
        made = Employee.objects.get(user__username="new")
        self.assertEqual((made.contact_number, str(made.date_of_joining)), ("99", "2026-01-05"))
        self.send("post", "invite", {"userName": "new", "email": "n@example.com"})
        self.send("post", "user", {"username": "bad", "password": "password1",
                                   "date_of_joining": "nope"}, expect=400)
        self.assertFalse(User.objects.filter(username="bad").exists())

    def test_technical_employees(self):
        body = self.send("post", "technical-employee-view", {
            "page": 0, "limit": 1, "q": "", "location": None,
            "order_by": "employee_name", "sort_by": "asc"})
        self.assertEqual((body["count"], body["employee"][0]["employee_name"]), (2, "Ada"))
        self.send("post", "technical-employee-view", {}, who=self.staff, expect=403)
