"""Deleting a board must never lose the tasks on it."""

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import Employee, Role, User

from .models import Board, Project, ProjectEmployee, Task


class DeleteBoardTests(TestCase):
    def setUp(self):
        role = Role.objects.create(name="Staff")
        self.people = []
        for name in ("member", "outsider"):
            user = User.objects.create(username=name, email=f"{name}@example.com")
            self.people.append(Employee.objects.create(
                first_name=name, last_name="Test", email=user.email, user=user, role=role))
        self.project = Project.objects.create(title="Portal")
        ProjectEmployee.objects.create(project=self.project, employee=self.people[0])
        self.board, self.target = (
            Board.objects.create(project=self.project, name=n, position=i)
            for i, n in enumerate(("To Do", "Done")))
        self.old = self.task("old", self.target)
        self.tasks = [self.task("one", self.board, 0), self.task("two", self.board, 1)]

    def task(self, title, board, position=0):
        return Task.objects.create(title=title, board=board, project=self.project,
                                   position=position)

    def delete(self, who=0, expect=200, **body):
        client = APIClient()
        client.force_authenticate(self.people[who].user)
        response = client.delete(f"/api/board/{self.board.id}", body, format="json")
        self.assertEqual(response.status_code, expect, response.content[:300])
        self.board.refresh_from_db()

    def test_tasks_move_to_the_chosen_board_in_order(self):
        self.delete(new_board_id=self.target.id)
        self.assertTrue(self.board.is_archive)
        self.assertEqual(list(self.target.tasks.filter(is_archive=False).values_list(
            "title", flat=True)), ["old", "one", "two"])

    def test_archived_tasks_stay_in_the_archive(self):
        self.delete(is_archive=True)
        self.assertEqual(Task.objects.filter(is_archive=True).count(), 2)

    def test_nothing_changes_for_a_wrong_board_or_person(self):
        other = Board.objects.create(project=Project.objects.create(title="X"), name="X")
        for body in ({"new_board_id": other.id}, {"new_board_id": self.board.id}):
            self.delete(expect=400, **body)
        self.delete(who=1, expect=403, is_archive=True)
        self.assertFalse(self.board.is_archive)
        self.assertEqual(self.board.tasks.filter(is_archive=False).count(), 2)
