"""The list filters the client sends, and the live attendance payload."""

import json
from datetime import date, datetime, timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import Department, Employee, Role, User
from attendance.models import DIRECTION_IN, DIRECTION_OUT, Punch, WorkingSession
from leave.models import Leave, LeaveDate
from projects.models import Project, ProjectEmployee, TimeLog
from recruitment.models import Interview
from workspace.models import ActionLog, Handover, Incident


class FilterTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin_role = Role.objects.create(
            name="Admin", is_access_to_employee=True, is_access_to_project=True,
            is_access_to_interview=True)
        cls.staff_role = Role.objects.create(name="Staff")
        cls.dept = Department.objects.create(name="Design")
        cls.admin = cls.person("Asha", cls.admin_role)
        cls.staff = cls.person("Bina", cls.staff_role, department=cls.dept)
        cls.other = cls.person("Chet", cls.staff_role)

    @classmethod
    def person(cls, name, role, **extra):
        user = User.objects.create(username=name.lower(), email=f"{name}@example.com".lower())
        employee = Employee.objects.create(first_name=name, last_name="Test", role=role,
                                           email=user.email, user=user, **extra)
        return employee

    def get(self, path, who=None, expect=200, **params):
        client = APIClient()
        client.force_authenticate((who or self.admin).user)
        response = client.get(f"/api/{path}", params)
        self.assertEqual(response.status_code, expect, response.content[:300])
        return response.json()

    def ids(self, path, who=None, **params):
        return {row["id"] for row in self.get(path, who, **params)["rows"]}

    def test_leave_requests(self):
        def leave(who, start, end, status):
            return Leave.objects.create(employee=who, leave_date=start, to_date=end,
                                        leave_status=status).id
        a = leave(self.staff, date(2026, 12, 20), date(2026, 12, 24), "approved")
        b = leave(self.other, date(2026, 12, 29), None, "request")
        c = leave(self.staff, date(2026, 11, 2), date(2026, 11, 2), "approved")
        LeaveDate.objects.create(leave_id=c, date=date(2026, 11, 2),
                                 requested_leave_type="fullday", approved_leave_type="halfday")
        path = "leave-request-details/"
        self.assertEqual(self.ids(path), {a, b, c})
        self.assertEqual(self.ids(path, status="approved"), {a, c})
        self.assertEqual(self.ids(path, status="approved_with_changes"), {c})
        self.assertEqual(self.ids(path, employee_id=self.other.id), {b})
        self.assertEqual(self.ids(path, startDate="22-12-26", endDate="23-12-26"), {a})
        self.assertEqual(self.ids(path, startDate="25-12-26"), {b})
        # Filters never widen what an ordinary employee may see.
        self.assertEqual(self.ids(path, self.other, employee_id=self.staff.id), set())

    def test_employees(self):
        self.assertEqual(self.ids("employee/", department=self.dept.id), {self.staff.id})
        self.assertEqual(self.ids("employee/", role=self.admin_role.id), {self.admin.id})
        self.assertEqual(self.ids("employee/", location="nowhere"), set())
        self.assertEqual(len(self.ids("employee/", location="null", role="null",
                                      department="null")), 3)

    def test_interviews(self):
        day = timezone.localdate() + timedelta(days=3)
        a = Interview.objects.create(name="A", interview_date=day, interviewer=self.staff).id
        Interview.objects.create(name="B", interview_date=day + timedelta(days=9))
        self.assertEqual(self.ids("interview", employee_id=self.staff.id), {a})
        self.assertEqual(self.ids("interview", endDate=day.isoformat()), {a})

    def test_incidents(self):
        def incident(category, day, severity):
            return Incident.objects.create(employee=self.staff, category=category,
                                           date_of_incident=day, severity=severity,
                                           added_by=self.admin).id
        a = incident("Late", date(2026, 1, 2), "low")
        b = incident("Theft", date(2026, 1, 3), "high")
        c = incident("Other", date(2026, 1, 4), "low")
        path = "get-all-incidents"
        self.assertEqual(self.ids(path, category="Late,Theft"), {a, b})
        self.assertEqual(self.ids(path, date="2026-01-03"), {b})
        self.assertEqual(self.ids(path, added_by=self.staff.id), set())
        # This screen sends the column as `sort_by` and the direction as `order_by`.
        rows = self.get(path, sort_by="date_of_incident", order_by="ASC")["rows"]
        self.assertEqual([r["id"] for r in rows], [a, b, c])

    def test_handovers_and_logs(self):
        a = Handover.objects.create(employee=self.staff, handover_to=self.other).id
        Handover.objects.create(employee=self.admin)
        self.assertEqual(self.ids("get_all_handover_emp_list", emp_id=self.other.id), {a})
        self.admin.user.is_admin = True
        log = ActionLog.objects.create(employee=self.staff, action="delete", entity="Task").id
        ActionLog.objects.create(employee=self.admin, action="create", entity="Board")
        for params in ({"user_id": self.staff.id}, {"action_type": "delete"},
                       {"target_type": "task"}):
            self.assertEqual(self.ids("user-logs/", **params), {log})
        self.assertEqual(self.ids("user-logs/", status="failed"), set())
        self.assertEqual(self.ids("user-logs/", endDate="01-01-20"), set())

    def test_user_logs_screen(self):
        self.admin.user.is_admin = True
        log = ActionLog.objects.create(employee=self.staff, action="delete", entity="Task")
        ActionLog.objects.create(action="create", entity="Board")
        data = self.get("user-logs/", action_type="delete")
        self.assertEqual(data["all_activities"], ["create", "delete"])
        self.assertEqual(data["all_types"], ["Board", "Task"])
        self.assertEqual(data["all_actionLog"]["count"], 1)
        row = data["all_actionLog"]["rows"][0]
        self.assertEqual((row["user"]["username"], row["action_type"], row["target_type"],
                          row["success_status"]), ("Bina Test", "delete", "Task", "success"))

        client = APIClient()
        client.force_authenticate(self.staff.user)
        self.assertEqual(client.get("/api/user-logs/").status_code, 403)
        self.assertEqual(client.delete("/api/user-logs/", {"ids": [log.id]}, format="json").status_code, 403)
        client.force_authenticate(self.admin.user)
        client.delete("/api/user-logs/", {}, format="json")
        self.assertEqual(ActionLog.objects.count(), 2)
        client.delete("/api/user-logs/", {"ids": [log.id]}, format="json")
        self.assertEqual(ActionLog.objects.count(), 1)
        self.assertFalse(ActionLog.objects.filter(id=log.id).exists())

    def test_time_logs(self):
        project = Project.objects.create(title="Portal")
        for who, day in ((self.staff, date(2026, 5, 1)), (self.other, date(2026, 5, 9))):
            TimeLog.objects.create(employee=who, project=project, date=day, minutes=60)
        rows = self.get("employee-wise-logs", startDate="01-05-26", endDate="02-05-26")["rows"]
        self.assertEqual([r["employee_id"] for r in rows], [self.staff.id])
        self.assertEqual(len(self.get("employee-wise-logs", q="chet")["rows"]), 1)
        self.assertEqual(self.get("project-time-logs", startDate="05-05-26")["count"], 1)

    def test_assets_and_announcements_accept_their_search(self):
        self.get("assets/", user="bina")
        self.get("get-publicAnnouncement/", q="x")
        self.get("excel-leave", employee_name="x")

    def test_live_attendance(self):
        now = timezone.now()
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        Punch.objects.create(employee=self.staff, punched_at=start, direction=DIRECTION_IN)
        Punch.objects.create(employee=self.other, punched_at=start, direction=DIRECTION_IN)
        Punch.objects.create(employee=self.other, punched_at=now, direction=DIRECTION_OUT)
        data = self.get("live-attendance")
        self.assertEqual([r["employee_id"] for r in data["in_office"]], [self.staff.id])
        self.assertEqual([r["employee_id"] for r in data["checked_out"]], [self.other.id])
        self.assertEqual((data["total_in_office"], data["total_checked_out"],
                          data["total_absent_today"], data["total_office_employees"]),
                         (1, 1, 1, 3))
        self.get("live-attendance", self.staff, expect=403)


class PunchFlowTests(TestCase):
    """The header's punch button: `/getuser` state plus the one toggle endpoint."""

    def setUp(self):
        self.user = User.objects.create(username="bina", email="bina@example.com")
        self.user.set_password("pass12345")
        self.user.save()
        self.employee = Employee.objects.create(
            first_name="Bina", last_name="Test", email=self.user.email, user=self.user)
        # A filler project keeps project ids and membership ids apart.
        Project.objects.create(title="Filler")
        self.project = Project.objects.create(title="Portal", status="in-progress")
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def join(self):
        ProjectEmployee.objects.create(employee=self.employee, project=self.project)

    def test_punch_in_time_can_be_picked(self):
        now = timezone.now()
        start = timezone.make_aware(datetime.combine(timezone.localdate(), datetime.min.time()))
        picked = start + (now - start) / 2
        for bad in (now + timedelta(hours=1), start - timedelta(minutes=1)):
            self.assertFalse(self.toggle(punchInOut=True, punchInTime=bad.isoformat())["status"])
        self.assertFalse(self.toggle(punchInOut=True, punchInTime="soon")["status"])
        self.assertEqual(Punch.objects.count(), 0)

        self.assertTrue(self.toggle(punchInOut=True, punchInTime=picked.isoformat())["status"])
        punch = Punch.objects.get()
        self.assertEqual((punch.punched_at, punch.direction, punch.is_manual), (picked, "in", True))

        # Punching out always uses the real time, and the next punch in comes after it.
        self.toggle(punchInOut=True, punchInTime=picked.isoformat())
        self.assertGreaterEqual(Punch.objects.get(direction="out").punched_at, now)
        self.assertFalse(self.toggle(punchInOut=True, punchInTime=picked.isoformat())["status"])

    def toggle(self, **body):
        return self.client.post("/api/start-working-on-project",
                                {"punchInOut": True, **body}, format="json").json()

    def me(self):
        self.client.force_authenticate(User.objects.get(pk=self.user.pk))
        return self.client.get("/api/getuser").json()["user"]

    def test_login_is_not_a_punch(self):
        APIClient().post("/api/login", {"loginOremail": "bina", "password": "pass12345"},
                         format="json")
        self.assertFalse(self.me()["is_login"])

    def test_in_then_out(self):
        self.join()
        self.assertTrue(self.toggle(project_id=self.project.id)["status"])
        me = self.me()
        self.assertTrue(me["is_login"])
        self.assertEqual(me["working_project"], "Portal")
        self.assertIsNotNone(me["punched_in_at"])
        summary = {"blocks": [{"text": "Fixed the portal"}], "entityMap": {}}
        self.assertTrue(self.toggle(work_summary=summary)["status"])
        me = self.me()
        self.assertEqual((me["is_login"], me["punched_in_at"], me["working_project"]),
                         (False, None, None))
        session = WorkingSession.objects.get()
        self.assertIsNotNone(session.ended_at)
        self.assertEqual(json.loads(session.note), summary)

    def test_a_rejected_project_records_no_punch(self):
        self.join()
        self.assertFalse(self.toggle(project_id=999)["status"])
        self.assertFalse(self.toggle()["status"])
        self.assertEqual(Punch.objects.count(), 0)

    def test_someone_without_projects_can_still_punch_in(self):
        self.assertTrue(self.toggle()["status"])
        self.assertTrue(self.me()["is_login"])

    def test_start_time_is_never_in_the_future(self):
        self.join()
        self.toggle(project_id=self.project.id, projectStartTime="23:59:59")
        self.assertLessEqual(WorkingSession.objects.get().started_at, timezone.now())

    def test_punch_out_needs_no_summary_and_survives_a_deleted_task(self):
        self.join()
        self.toggle(project_id=self.project.id)
        WorkingSession.objects.update(started_at=timezone.now() - timedelta(minutes=30))
        self.assertTrue(self.toggle(work_summary=None, working_task_id=999)["status"])
        self.assertFalse(self.me()["is_login"])
        self.assertEqual(TimeLog.objects.get().minutes, 30)
