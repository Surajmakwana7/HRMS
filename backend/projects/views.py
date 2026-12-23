"""Projects, members, Kanban boards, tasks, comments, labels and time logs.

The board screen reorders by drag and drop, so boards and tasks carry an
explicit `position` that the move endpoints rewrite. Every move is recorded in
`TaskAction`, which is what the activity panel reads.
"""

import json
from datetime import datetime, timedelta

from django.db import transaction
from django.db.models import Count, Prefetch, Q, Sum, Value
from django.db.models.functions import Concat
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.decorators import api_view

from accounts.models import Employee
from core.crud import collection_view, detail_view, list_view
from core.envelope import fail, ok
from core.params import as_id, as_ids
from core.permissions import may_see_project, may_see_task
from core.views import SearchSortListView, filter_date_range

from .models import (
    Board,
    Label,
    Priority,
    Project,
    ProjectEmployee,
    ProjectNote,
    Task,
    TaskAction,
    TaskAssignment,
    TaskComment,
    TaskFile,
    TaskLabel,
    TimeLog,
)
from .serializers import (
    BoardSerializer,
    LabelSerializer,
    PrioritySerializer,
    ProjectEmployeeSerializer,
    ProjectNoteSerializer,
    ProjectSerializer,
    TaskActionSerializer,
    TaskAssignmentSerializer,
    TaskCommentSerializer,
    TaskFileSerializer,
    TaskSerializer,
    TimeLogSerializer,
)


def me(request):
    return getattr(request.user, "employee", None)


def record(task, employee, action, detail=""):
    TaskAction.objects.create(task=task, employee=employee, action=action, detail=detail)


# --------------------------------------------------------------------------
# projects
# --------------------------------------------------------------------------

class ProjectListView(SearchSortListView):
    serializer_class = ProjectSerializer
    search_fields = ["title", "prefix", "description"]
    sort_fields = ["title", "status", "createdAt"]
    default_ordering = "title"

    def get_queryset(self):
        queryset = Project.objects.filter(is_active=True).select_related(
            "owner", "created_by").prefetch_related("members__employee")
        params = self.request.query_params

        if params.get("is_archive") in ("true", "false"):
            queryset = queryset.filter(is_archive=params["is_archive"] == "true")
        else:
            queryset = queryset.filter(is_archive=False)
        if params.get("status"):
            queryset = queryset.filter(status=params["status"])
        # The All Projects dropdowns. An untouched one arrives as "null".
        status = params.get("project_status")
        if status and status != "null":
            queryset = queryset.filter(status=status)
        # `name` carries the manager's employee id, which the project form
        # stores as "Created By".
        manager = params.get("name", "")
        if manager.isdigit():
            queryset = queryset.filter(created_by_id=manager)
        developer = params.get("employeeName", "").strip()
        if developer:
            people = Employee.objects.annotate(
                label=Concat("first_name", Value(" "), "last_name")
            ).filter(label__iexact=developer)
            queryset = queryset.filter(members__in=ProjectEmployee.objects.filter(
                is_active=True, employee__in=people))
        # "My projects" in the sidebar: only what this viewer is a member of.
        if params.get("only_mine") == "true":
            employee = me(self.request)
            queryset = queryset.filter(members__employee=employee) if employee \
                else queryset.none()
        return queryset.distinct()

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        # The All Projects table reads `project_list`; other callers read `rows`.
        response.data["project_list"] = response.data["rows"]
        return response


@api_view(["POST", "DELETE"])
def project_collection(request):
    if request.method == "DELETE":
        project = Project.objects.filter(pk=as_id(request.data.get("id"))).first()
        if project is None:
            return fail("Project not found.", 404)
        if not may_see_project(request, project.id):
            return fail("You do not have access to this project.", 403)
        project.is_active = False
        project.save(update_fields=["is_active", "updatedAt"])
        return ok(message="Project deleted successfully.")

    serializer = ProjectSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    project = serializer.save()
    if project.created_by_id is None:
        project.created_by = me(request)
        project.save(update_fields=["created_by", "updatedAt"])

    for member in request.data.get("project_employee") or []:
        employee_id = member.get("employee_id") if isinstance(member, dict) else member
        if employee_id:
            ProjectEmployee.objects.get_or_create(
                project=project, employee_id=employee_id,
                defaults={"role": (member or {}).get("role", "")
                          if isinstance(member, dict) else ""})

    _seed_boards(project)
    return ok({"project": ProjectSerializer(project).data},
              message="Project added successfully.")


def _seed_boards(project):
    """A new project starts with the usual three columns.

    Without them the Kanban opens empty and there is nowhere to drop a task.
    """
    for position, name in enumerate(("To Do", "In Progress", "Done")):
        Board.objects.get_or_create(project=project, name=name,
                                    defaults={"position": position})


@api_view(["PUT"])
def project_detail(request, pk):
    project = Project.objects.filter(pk=pk, is_active=True).first()
    if project is None:
        return fail("Project not found.", 404)
    serializer = ProjectSerializer(project, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return ok({"project": serializer.data}, message="Project updated successfully.")


@api_view(["POST"])
def upload_logo(request):
    project = Project.objects.filter(pk=request.data.get("project_id")).first()
    if project is None:
        return fail("Project not found.", 404)
    logo = request.FILES.get("logo") or request.FILES.get("file")
    if logo is None:
        return fail("No logo was uploaded.")
    project.logo = logo
    project.save(update_fields=["logo", "updatedAt"])
    return ok({"project": ProjectSerializer(project).data},
              message="Logo uploaded successfully.")


@api_view(["GET"])
def project_names(request):
    """Id and title for the project dropdowns.

    Rows carry `project_id`, which is the key the picker maps over. An
    employee-only viewer sees just the projects they are on — the dropdown
    switches the board, so listing projects they cannot open would dead-end.
    """
    from core.permissions import may_see_projects

    queryset = Project.objects.filter(is_active=True, is_archive=False)
    employee = me(request)
    if employee is not None and not may_see_projects(request):
        queryset = queryset.filter(members__employee=employee,
                                   members__is_active=True).distinct()

    rows = [{"id": p.id, "project_id": p.id, "title": p.title, "prefix": p.prefix,
             "status": p.status}
            for p in queryset]
    return ok({"project_list": {"rows": rows, "count": len(rows)},
               "rows": rows, "count": len(rows)})


# --------------------------------------------------------------------------
# project members
# --------------------------------------------------------------------------

project_employee_list = list_view(
    ProjectEmployee, ProjectEmployeeSerializer,
    search=["employee__first_name", "employee__last_name", "role"],
    sort=["role", "createdAt"], base_filter={"is_active": True},
    filters=["project_id", "employee_id"])

_project_employee_collection = collection_view(
    ProjectEmployee, ProjectEmployeeSerializer, "project_employee",
    label="project employee")


@api_view(["POST", "DELETE"])
def project_employee_collection(request):
    """Adding people to a project arrives as a batch.

    The dialog posts `{project_id, project_employee: [{employee_id, role,
    notes}, ...]}` — one row per person — rather than a flat record.
    """
    if request.method == "DELETE":
        # Removing a member: the table sends the selection as a list of
        # membership ids. Handled here rather than delegated, because passing
        # a DRF request into a second @api_view re-wraps it and throws.
        raw = request.data.get("id")
        ids = raw if isinstance(raw, (list, tuple)) else [raw]
        ids = [int(i) for i in ids if str(i).strip().isdigit()]
        members = list(ProjectEmployee.objects.filter(pk__in=ids))
        if not members:
            return fail("Project employee not found.", 404)
        for member in members:
            member.is_active = False
            member.save(update_fields=["is_active", "updatedAt"])
        removed = [m.pk for m in members]
        return ok({"deleted_id": removed if isinstance(raw, (list, tuple)) else removed[0]},
                  message="Project employee deleted successfully.")

    rows = request.data.get("project_employee")
    if not isinstance(rows, list):
        return fail("No employee was selected.")

    raw = request.data.get("project_id")
    # The dialog sometimes hands over the whole project rather than its id.
    if isinstance(raw, dict):
        raw = raw.get("id") or raw.get("project_id")
    project = Project.objects.filter(pk=raw).first() if str(raw).isdigit() else None
    if project is None:
        return fail("Project not found.", 404)

    added = []
    for row in rows:
        employee_id = row.get("employee_id")
        if not str(employee_id).isdigit():
            continue
        if not Employee.objects.filter(pk=int(employee_id)).exists():
            continue
        member, _ = ProjectEmployee.objects.get_or_create(
            project=project, employee_id=int(employee_id),
            defaults={"role": row.get("role") or "", "notes": row.get("notes") or ""})
        # Re-adding someone who was taken off the project puts them back.
        changed = []
        if not member.is_active:
            member.is_active = True
            changed.append("is_active")
        if row.get("role"):
            member.role = row["role"]
            changed.append("role")
        if row.get("notes"):
            member.notes = row["notes"]
            changed.append("notes")
        if changed:
            member.save(update_fields=[*changed, "updatedAt"])
        added.append(member)

    if not added:
        return fail("No employee was selected.")

    return ok({"project_employee": ProjectEmployeeSerializer(added, many=True).data},
              message="Project employee added successfully.")
project_employee_detail = detail_view(
    ProjectEmployee, ProjectEmployeeSerializer, "project_employee",
    label="project employee")


@api_view(["GET"])
def show_employee(_request, pk):
    """`/show-employee/{id}` — id is the **employee**, not the project.

    This is the "My Projects" screen: one row per project the person is on.
    `onSuccess: (data) => data.employee` makes `body.employee` the redux
    state, and the table then maps `state.data.rows`, so the array has to sit
    inside an object under `employee`.
    """
    from attendance.models import WorkingSession

    raw = str(pk).strip()
    if not raw.isdigit():
        # Fires once before `getUserData` resolves, with the literal
        # "undefined". Answer in the envelope rather than Django's HTML 404.
        return fail("No employee was given.", 400)
    pk = int(raw)

    queryset = ProjectEmployee.objects.filter(
        employee_id=pk, is_active=True).select_related("employee", "project")

    working = set(WorkingSession.objects.filter(
        employee_id=pk, ended_at__isnull=True).values_list("project_id", flat=True))
    rows = ProjectEmployeeSerializer(
        queryset, many=True, context={"working_project_ids": working}).data

    payload = {"rows": rows, "count": len(rows)}
    return ok({"employee": payload, "project_employee": rows, **payload})


@api_view(["GET"])
def project_members(_request, pk):
    """Members of one project, for the project-side screens."""
    queryset = ProjectEmployee.objects.filter(
        project_id=pk, is_active=True).select_related("employee", "project")
    rows = ProjectEmployeeSerializer(queryset, many=True).data
    return ok({"employee": {"rows": rows, "count": len(rows)},
               "project_employee": rows, "rows": rows, "count": len(rows)})


@api_view(["GET"])
def project_tree_view(request):
    """Members nested under their senior, for the org-chart component.

    Anyone without a senior, or whose senior is not on the project, becomes a
    root so nobody disappears from the chart.
    """
    project_id = request.query_params.get("project_id")
    members = ProjectEmployee.objects.filter(is_active=True).select_related(
        "employee", "senior")
    if project_id:
        members = members.filter(project_id=project_id)

    by_senior = {}
    present = {m.employee_id for m in members}
    for member in members:
        parent = member.senior_id if member.senior_id in present else None
        by_senior.setdefault(parent, []).append(member)

    def build(parent_id):
        return [
            {
                "id": m.employee_id,
                "name": m.employee.display_name or m.employee.full_name,
                "role": m.role,
                "image": m.employee.image.url if m.employee.image else None,
                "children": build(m.employee_id),
            }
            for m in by_senior.get(parent_id, [])
        ]

    tree = build(None)
    return ok({"employee": tree, "rows": tree, "count": len(tree)})


@api_view(["POST"])
def create_employee_notes(request):
    """The Notes dialog on "My Projects".

    `id` is the membership row, and the body is the rich-text HTML the Draft
    editor produced.
    """
    member = ProjectEmployee.objects.filter(pk=request.data.get("id")).first()
    if member is None:
        return fail("Project employee not found.", 404)

    member.notes = request.data.get("employee_notes") or request.data.get("notes") or ""
    member.save(update_fields=["notes", "updatedAt"])
    return ok({"notes": ProjectEmployeeSerializer(member).data},
              message="Notes saved successfully.")


@api_view(["POST"])
def start_working_on_project(request):
    """Switch the working project, and optionally toggle the attendance punch.

    The client uses this one endpoint for three things:

    * tick a project       -> `{project_id, punchInOut: !is_login}`
    * untick it            -> `{project_id: null}`
    * punch out for the day-> `{punchInOut: true}` with **no** project

    So `punchInOut` means "also toggle the punch", not "punch in": the
    direction follows the employee's current state, exactly as the header
    button does. Treating it as punch-in left people permanently punched in.
    """
    from attendance.models import DIRECTION_IN, DIRECTION_OUT, Punch, WorkingSession
    from attendance.views import day_bounds, last_punch_today

    employee_id = request.data.get("employee_id") or getattr(me(request), "id", None)
    if not employee_id:
        return fail("An employee is required.")

    project_id = request.data.get("project_id") or None
    now = timezone.now()

    punched_direction = None
    if request.data.get("punchInOut"):
        last = last_punch_today(employee_id)
        punched_direction = (DIRECTION_OUT if last and last.direction == DIRECTION_IN
                             else DIRECTION_IN)
    if punched_direction == DIRECTION_OUT:
        project_id = None

    # Every check comes before the first write: a refused request must not
    # leave a punch behind.
    memberships = ProjectEmployee.objects.filter(
        employee_id=employee_id, is_active=True).select_related("project")
    membership = None
    if project_id:
        membership = memberships.filter(project_id=project_id).first()
        if membership is None:
            return fail("That employee is not assigned to this project.", 404)
        if membership.project.status == "completed":
            return fail(
                "Kindly request the Project Manager to designate this project as In Progress.")
    elif (punched_direction == DIRECTION_IN
          and memberships.exclude(project__status__startswith="completed").exists()):
        return fail("Select a project to punch in.")

    summary = request.data.get("work_summary") or ""
    if not isinstance(summary, str):
        summary = json.dumps(summary)

    # The punch window lets people enter when they really arrived.
    punched_at = now
    picked = request.data.get("punchInTime") if punched_direction == DIRECTION_IN else None
    if picked:
        punched_at = parse_datetime(str(picked)) if isinstance(picked, str) else None
        if punched_at is None or timezone.is_naive(punched_at):
            return fail("That punch in time is not valid.")
        if punched_at > now:
            return fail("The punch in time cannot be in the future.")
        if punched_at < day_bounds(timezone.localdate())[0]:
            return fail("That punch in time is too early for today's attendance.")
        if last and punched_at <= last.punched_at:
            return fail("The punch in time must be after your last punch out.")

    # Close whatever was open and bank the minutes before switching.
    _close_open_sessions(employee_id, now, summary,
                         task_id=request.data.get("working_task_id") or None)

    if punched_direction:
        employee = Employee.objects.filter(pk=employee_id).first()
        Punch.objects.create(
            employee_id=employee_id, punched_at=punched_at, direction=punched_direction,
            device_type="web", is_manual=bool(picked),
            emp_code=(employee.easy_time_id or employee.employee_code) if employee else "")

    if membership is None:
        message = {DIRECTION_OUT: "Punched out successfully.",
                   DIRECTION_IN: "Punched in successfully."}.get(
                       punched_direction, "Stopped working on the project.")
        return ok({"project": None, "direction": punched_direction}, message=message)

    started_at = _parse_start_time(request.data.get("projectStartTime"), punched_at)
    WorkingSession.objects.create(employee_id=employee_id, project_id=project_id,
                                  started_at=started_at)

    return ok({"project": ProjectSerializer(membership.project).data,
               "direction": punched_direction},
              message="Punched in successfully." if punched_direction
              else "Working project updated successfully.")


def _close_open_sessions(employee_id, when, summary="", task_id=None):
    """End open sessions and write the minutes to a time log.

    `task_id` attributes the time to the card the employee had open, which the
    punch-out dialog sends as `working_task_id`.
    """
    from attendance.models import WorkingSession

    # The browser remembers the last card, which may have been deleted since.
    if task_id and not Task.objects.filter(pk=task_id).exists():
        task_id = None

    for session in WorkingSession.objects.filter(
            employee_id=employee_id, ended_at__isnull=True):
        session.ended_at = when
        if summary:
            session.note = summary
        session.save(update_fields=["ended_at", "note", "updatedAt"])
        if session.project_id and session.minutes > 0:
            TimeLog.objects.create(
                employee_id=employee_id, project_id=session.project_id,
                task_id=session.task_id or task_id, date=timezone.localdate(),
                minutes=session.minutes, note=summary or "Logged on project switch")

    TaskAssignment.objects.filter(employee_id=employee_id, is_working=True).update(
        is_working=False)


def _parse_start_time(value, default):
    """An ISO time with its offset, or a bare "HH:MM[:SS]". Never in the future:
    a bare time is the browser's local one, which can be ahead of the server."""
    if not value:
        return default
    from datetime import datetime

    try:
        moment = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        if moment.tzinfo:
            return min(moment, default)
    except ValueError:
        pass

    for fmt in ("%H:%M:%S", "%H:%M"):
        try:
            parsed = datetime.strptime(str(value), fmt).time()
        except ValueError:
            continue
        return min(default, timezone.make_aware(
            datetime.combine(timezone.localdate(), parsed)))
    return default


# --------------------------------------------------------------------------
# boards
# --------------------------------------------------------------------------

@api_view(["GET", "POST"])
def board_collection(request):
    if request.method == "GET":
        queryset = Board.objects.filter(is_archive=False).select_related("project")
        raw_project = str(request.query_params.get("project_id") or "").strip()
        if raw_project and not may_see_project(request, raw_project):
            # A board carries task titles, comments and time logs.
            return fail("You do not have permission to view this project.", 403)
        if raw_project:
            # A non-numeric project id would raise on the cast; answer in the
            # envelope rather than with a stack trace.
            if not raw_project.isdigit():
                return ok({"board_list": {"rows": [], "count": 0},
                           "board": [], "rows": [], "count": 0})
            queryset = queryset.filter(project_id=int(raw_project))

        # The toolbar's search sends `q` here and expects the **tasks** to be
        # filtered, not the boards: every column stays, holding only matches.
        term = (request.query_params.get("q") or "").strip()
        visible = Task.objects.filter(is_archive=False, is_deleted=False)
        if term:
            visible = visible.filter(Q(title__icontains=term)
                                     | Q(description__icontains=term))
        if request.query_params.get("user_only") in ("true", "1"):
            viewer = me(request)
            if viewer is not None:
                visible = visible.filter(assignments__employee=viewer)

        queryset = queryset.prefetch_related(
            Prefetch("tasks", queryset=visible.order_by("position", "id"),
                     to_attr="visible_tasks"))
        rows = BoardSerializer(queryset, many=True).data
        # `board_list` for the redux list instance, `board` for ProjectDetail,
        # which reads `data.board.length` unguarded.
        return ok({"board_list": {"rows": rows, "count": len(rows)},
                   "board": rows, "rows": rows, "count": len(rows)})

    serializer = BoardSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    board = serializer.save(position=_next_position(
        Board.objects.filter(project_id=request.data.get("project_id"))))
    return ok({"board": BoardSerializer(board).data}, message="Board added successfully.")


def _next_position(queryset):
    last = queryset.order_by("-position").first()
    return (last.position + 1) if last else 0


@api_view(["PUT", "DELETE"])
def board_detail(request, pk):
    board = Board.objects.filter(pk=pk).first()
    if board is None:
        return fail("Board not found.", 404)

    if request.method == "DELETE":
        if not may_see_project(request, board.project_id):
            return fail("You do not have access to this project.", 403)
        # The dialog sends the board its tasks move to, or asks to archive them.
        tasks = Task.objects.filter(board=board, is_archive=False, is_deleted=False)
        target = None
        if request.data.get("new_board_id"):
            target = Board.objects.filter(
                pk=as_id(request.data["new_board_id"]), project_id=board.project_id,
                is_archive=False).exclude(pk=board.pk).first()
            if target is None:
                return fail("Choose another board to move the tasks to.")
        with transaction.atomic():
            if target:
                start = Task.objects.filter(board=target).count()
                for offset, task in enumerate(tasks.order_by("position", "id")):
                    task.board, task.position = target, start + offset
                    task.save(update_fields=["board", "position", "updatedAt"])
            else:
                tasks.update(is_archive=True)
            board.is_archive = True
            board.save(update_fields=["is_archive", "updatedAt"])
        return ok(message="Board deleted successfully.")

    # A drag gives the new index; everything between shifts to make room.
    if "new_index" in request.data or "position" in request.data:
        target = int(request.data.get("new_index", request.data.get("position", 0)))
        _reorder(Board.objects.filter(project_id=board.project_id, is_archive=False),
                 board, target)
        board.refresh_from_db()

    serializer = BoardSerializer(board, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return ok({"board": serializer.data}, message="Board updated successfully.")


def _reorder(queryset, moved, target_index):
    """Rewrite `position` across the column so indexes stay contiguous.

    Cheaper to renumber the whole list than to patch gaps: these lists are
    tens of rows, not thousands.
    """
    ordered = [row for row in queryset.order_by("position", "id") if row.pk != moved.pk]
    ordered.insert(max(0, min(target_index, len(ordered))), moved)
    for index, row in enumerate(ordered):
        if row.position != index:
            row.position = index
            row.save(update_fields=["position", "updatedAt"])


# --------------------------------------------------------------------------
# tasks
# --------------------------------------------------------------------------

@api_view(["GET"])
def task_list(request, pk):
    """`/task/{id}` — id is the **task**, and the card dialog reads
    `data.tasks[0]`.

    `listPath` points the redux layer at `data.task_list`, which therefore has
    to be an array rather than a paged object.
    """
    queryset = Task.objects.filter(pk=pk, is_deleted=False).select_related(
        "priority", "board", "project").prefetch_related(
        "assignments__employee", "files", "comments__employee",
        "label_relations__label")
    task = queryset.first()
    if task is None:
        return fail("Task not found.", 404)
    if not may_see_task(request, task):
        return fail("You do not have permission to view this task.", 403)

    rows = TaskSerializer(queryset, many=True, context={"request": request}).data
    return ok({"tasks": rows, "task_list": rows, "rows": rows, "count": len(rows)})


@api_view(["POST"])
def create_task(request):
    board = Board.objects.filter(pk=request.data.get("board_id")).first()
    target = request.data.get("project_id") or getattr(board, "project_id", None)
    if not may_see_project(request, target):
        return fail("You do not have permission to add to this project.", 403)
    """Create a card.

    The Kanban's quick-add posts `{title, description: null, user_id,
    project_id, board_id, task_priority_id}`, so the payload is normalised
    before validation: a null description is an empty one, the priority
    arrives under its UI name, and `user_id` is the author rather than a task
    field.
    """
    board = Board.objects.filter(pk=request.data.get("board_id")).first()
    if board is None:
        return fail("Board not found.", 404)

    title = (request.data.get("title") or "").strip()
    if not title:
        return fail("Please enter a valid title.")

    priority_id = request.data.get("task_priority_id") or request.data.get("priority_id")
    if priority_id and not Priority.objects.filter(pk=priority_id).exists():
        # An unknown priority should not block the card.
        priority_id = None

    task = Task.objects.create(
        board=board,
        project_id=board.project_id,
        title=title,
        description=request.data.get("description") or "",
        priority_id=priority_id,
        due_date=request.data.get("due_date") or None,
        assigned_by=me(request),
        position=_next_position(Task.objects.filter(board=board)),
    )
    record(task, me(request), "created", task.title)
    return ok({"task": TaskSerializer(task).data}, message="Task added successfully.")


@api_view(["PUT", "DELETE"])
def task_detail(request, pk):
    task = Task.objects.filter(pk=pk).first()
    if task is None:
        return fail("Task not found.", 404)
    if not may_see_task(request, task):
        return fail("You do not have permission to view this task.", 403)

    if request.method == "DELETE":
        # One endpoint, two actions: the drawer's "Archive" sends
        # `is_archive`, which keeps the task in the archive drawer, while
        # "Delete Task" sends none and the task goes for good.
        archiving = str(request.data.get("is_archive") or "").strip() not in ("", "0", "false", "False")
        if archiving:
            task.is_archive = True
            task.save(update_fields=["is_archive", "updatedAt"])
            record(task, me(request), "archived", task.title)
            return ok({"task": task.id}, message="Task archived successfully.")

        task.is_deleted = True
        task.is_archive = False
        task.save(update_fields=["is_deleted", "is_archive", "updatedAt"])
        record(task, me(request), "deleted", task.title)
        return ok({"task": task.id}, message="Task deleted successfully.")

    moved_board = request.data.get("new_board_id") or request.data.get("board_id")
    if moved_board and int(moved_board) != task.board_id:
        old = task.board.name
        task.board_id = int(moved_board)
        task.save(update_fields=["board", "updatedAt"])
        record(task, me(request), "moved", f"{old} -> {task.board.name}")

    if "new_index" in request.data or "position" in request.data:
        target = int(request.data.get("new_index", request.data.get("position", 0)))
        _reorder(Task.objects.filter(board_id=task.board_id, is_archive=False,
                                     is_deleted=False), task, target)
        task.refresh_from_db()

    serializer = TaskSerializer(task, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()

    if request.data.get("is_completed"):
        record(task, me(request), "completed", task.title)
    return ok({"task": serializer.data}, message="Task updated successfully.")


@api_view(["PUT"])
def task_file(request, pk):
    task = Task.objects.filter(pk=pk).first()
    if task is None:
        return fail("Task not found.", 404)
    uploaded = request.FILES.get("file")
    if uploaded is None:
        return fail("No file was uploaded.")
    record_row = TaskFile.objects.create(task=task, file=uploaded,
                                         original_name=uploaded.name,
                                         uploaded_by=me(request))
    record(task, me(request), "attached", uploaded.name)
    return ok({"file": TaskFileSerializer(record_row).data},
              message="File uploaded successfully.")


@api_view(["PUT"])
def task_resend(request, pk):
    """Send an archived task back to a board.

    Named "resend" in the API, but the archive drawer's "Send to board" is its
    only caller: it posts the target `board_id` and the `index` to drop it at.
    """
    task = Task.objects.filter(pk=pk).first()
    if task is None:
        return fail("Task not found.", 404)

    board_id = request.data.get("board_id") or task.board_id
    board = Board.objects.filter(pk=board_id).first()
    if board is None:
        return fail("Board not found.", 404)

    task.board = board
    task.project_id = board.project_id
    task.is_archive = False
    task.save(update_fields=["board", "project", "is_archive", "updatedAt"])

    try:
        index = int(request.data.get("index"))
    except (TypeError, ValueError):
        index = None
    if index is not None:
        _reorder(Task.objects.filter(board=board, is_archive=False,
                                     is_deleted=False), task, index)
        task.refresh_from_db()

    record(task, me(request), "restored", board.name)
    return ok({"task": TaskSerializer(task).data},
              message="Task moved back to the board.")


# --------------------------------------------------------------------------
# assignments, comments, labels
# --------------------------------------------------------------------------

@api_view(["GET", "POST"])
def task_assignment(request):
    if request.method == "GET":
        queryset = TaskAssignment.objects.select_related("employee")
        if request.query_params.get("task_id"):
            queryset = queryset.filter(task_id=request.query_params["task_id"])
        if request.query_params.get("employee_id"):
            queryset = queryset.filter(employee_id=request.query_params["employee_id"])
        rows = TaskAssignmentSerializer(queryset, many=True).data
        return ok({"rows": rows, "count": len(rows)})

    task = Task.objects.filter(pk=as_id(request.data.get("task_id"))).first()
    if task is None:
        return fail("Task not found.", 404)
    if not may_see_task(request, task):
        return fail("You do not have access to this task.", 403)

    employee_ids = as_ids(request.data.get("employee_ids"))
    employee_ids += [i for i in as_ids(request.data.get("employee_id"))
                     if i not in employee_ids]

    created = []
    for employee_id in employee_ids:
        assignment, _ = TaskAssignment.objects.get_or_create(task=task,
                                                             employee_id=employee_id)
        created.append(assignment)
        record(task, me(request), "assigned", str(employee_id))

    rows = TaskAssignmentSerializer(created, many=True).data
    return ok({"rows": rows, "count": len(rows)}, message="Assigned successfully.")


@api_view(["DELETE"])
def task_assignment_detail(_request, pk):
    assignment = TaskAssignment.objects.filter(pk=pk).first()
    if assignment is None:
        return fail("Assignment not found.", 404)
    assignment.delete()
    return ok(message="Assignment removed successfully.")


@api_view(["PUT"])
def task_assignment_working_member(request):
    """Who on this task is actively working it."""
    assignment = TaskAssignment.objects.filter(pk=request.data.get("id")).first()
    if assignment is None:
        return fail("Assignment not found.", 404)

    working = bool(request.data.get("is_working"))
    if working:
        TaskAssignment.objects.filter(employee=assignment.employee, is_working=True).exclude(
            pk=assignment.pk).update(is_working=False)
    assignment.is_working = working
    assignment.save(update_fields=["is_working", "updatedAt"])
    return ok({"assignment": TaskAssignmentSerializer(assignment).data},
              message="Updated successfully.")


@api_view(["GET", "POST"])
def task_comment(request):
    employee = me(request)
    if request.method == "GET":
        queryset = TaskComment.objects.select_related("employee").prefetch_related("read_by")
        if request.query_params.get("task_id"):
            queryset = queryset.filter(task_id=request.query_params["task_id"])
        rows = TaskCommentSerializer(queryset, many=True,
                                     context={"employee": employee}).data
        return ok({"comment_list": {"rows": rows, "count": len(rows)},
                   "rows": rows, "count": len(rows)})

    task = Task.objects.filter(pk=as_id(request.data.get("task_id"))).first()
    if task is None:
        return fail("Task not found.", 404)
    if not may_see_task(request, task):
        return fail("You do not have access to this task.", 403)

    # The comment box posts multipart: `comment`, `user_id` (the user, not the
    # employee), `task_id`, `project_id`, repeated `comment_file` and
    # repeated `mention_id`.
    author = _author_for(request, employee)
    comment = TaskComment.objects.create(
        task=task, employee=author,
        body=request.data.get("comment") or request.data.get("body") or "")
    _save_comment_files(request, comment)
    _set_mentions(request, comment)
    # The feed shows "(edited)" whenever the two timestamps differ, and
    # auto_now/auto_now_add land microseconds apart on insert.
    TaskComment.objects.filter(pk=comment.pk).update(updatedAt=comment.createdAt)
    comment.refresh_from_db()

    record(task, author, "commented")
    return ok({"comment": TaskCommentSerializer(
        comment, context={"employee": author}).data,
        "action": _comment_entry(request, comment)},
        message="Comment added successfully.")


def _author_for(request, fallback):
    """`user_id` names the user account, not the employee row."""
    raw = str(request.data.get("user_id") or "").strip()
    if raw.isdigit():
        return Employee.objects.filter(user_id=int(raw)).first() or fallback
    return fallback


def _save_comment_files(request, comment):
    from .models import CommentFile

    # An edit sends back the attachments it kept, comma-joined by FormData;
    # drop anything missing. Before adding the new ones, which it never lists.
    kept = request.data.getlist("old_comment_file") \
        if hasattr(request.data, "getlist") else []
    if kept:
        kept_names = {k.split("/")[-1] for k in ",".join(kept).split(",") if k}
        for row in comment.files.filter(is_deleted=False):
            if row.file and row.file.name.split("/")[-1] not in kept_names:
                row.is_deleted = True
                row.save(update_fields=["is_deleted", "updatedAt"])

    for uploaded in request.FILES.getlist("comment_file"):
        CommentFile.objects.create(comment=comment, file=uploaded)


def _set_mentions(request, comment):
    raw = request.data.getlist("mention_id") \
        if hasattr(request.data, "getlist") else (request.data.get("mentions") or [])
    ids = [int(i) for i in raw if str(i).strip().isdigit()]
    if ids:
        comment.mentions.set(Employee.objects.filter(pk__in=ids))


@api_view(["PUT", "DELETE"])
def task_comment_detail(request, pk):
    comment = TaskComment.objects.filter(pk=pk).first()
    if comment is None:
        return fail("Comment not found.", 404)

    if request.method == "DELETE":
        viewer = me(request)
        if comment.employee_id and viewer is not None and comment.employee_id != viewer.id:
            from core.permissions import may_see_employees, may_see_project, may_see_task
            if not may_see_employees(request):
                return fail("You may only delete your own comment.", 403)
        comment.delete()
        return ok({"comment": pk}, message="Comment deleted successfully.")

    # Only the author may edit their own comment — the feed shows the edit
    # and delete buttons by comparing `user_id`, but that is display only.
    viewer = me(request)
    if comment.employee_id and viewer is not None and comment.employee_id != viewer.id:
        from core.permissions import may_see_employees, may_see_project, may_see_task
        if not may_see_employees(request):
            return fail("You may only change your own comment.", 403)

    body = request.data.get("comment")
    if body is None:
        body = request.data.get("body")
    if body is not None:
        comment.body = body
        comment.save(update_fields=["body", "updatedAt"])
    _save_comment_files(request, comment)
    return ok({"comment": TaskCommentSerializer(
        comment, context={"employee": viewer}).data,
        "action": _comment_entry(request, comment)},
        message="Comment updated successfully.")


@api_view(["POST"])
def mark_comment_read(request):
    employee = me(request)
    if employee is None:
        return fail("Only an employee can mark comments read.", 403)

    task_id = request.data.get("task_id")
    comment_id = request.data.get("id")
    queryset = TaskComment.objects.filter(pk=comment_id) if comment_id \
        else TaskComment.objects.filter(task_id=task_id)
    for comment in queryset:
        comment.read_by.add(employee)
    return ok(message="Marked as read.")


label_list = list_view(Label, LabelSerializer, search=["name"], sort=["name"],
                       ordering="name", filters=["project_id"])
label_detail = detail_view(Label, LabelSerializer, "label")


@api_view(["GET", "POST", "DELETE"])
def label_collection(request):
    """`/label` serves all three verbs.

    The card dialog GETs it and reads `data.labels`, so the array is returned
    under that key as well as the generic `rows`.
    """
    if request.method == "GET":
        queryset = Label.objects.all()
        if request.query_params.get("project_id"):
            queryset = queryset.filter(project_id=request.query_params["project_id"])
        rows = LabelSerializer(queryset, many=True).data
        return ok({"labels": rows, "rows": rows, "count": len(rows)})

    if request.method == "DELETE":
        label = Label.objects.filter(pk=request.data.get("id")).first()
        if label is None:
            return fail("Label not found.", 404)
        label.delete()
        return ok(message="Label deleted successfully.")

    serializer = LabelSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return ok({"label": serializer.data}, message="Label added successfully.")


@api_view(["GET", "POST"])
def task_label_relations(request):
    if request.method == "GET":
        queryset = TaskLabel.objects.select_related("label")
        if request.query_params.get("task_id"):
            queryset = queryset.filter(task_id=request.query_params["task_id"])
        rows = [{"id": r.id, "task_id": r.task_id, "label_id": r.label_id,
                 "name": r.label.name, "colour": r.label.colour} for r in queryset]
        return ok({"rows": rows, "count": len(rows)})

    relation, _ = TaskLabel.objects.get_or_create(
        task_id=request.data.get("task_id"), label_id=request.data.get("label_id"))
    return ok({"id": relation.id}, message="Label added successfully.")


@api_view(["DELETE"])
def task_label_relation_detail(_request, pk):
    relation = TaskLabel.objects.filter(pk=pk).first()
    if relation is None:
        return fail("Label relation not found.", 404)
    relation.delete()
    return ok(message="Label removed successfully.")


@api_view(["GET"])
def priority_list(_request):
    rows = PrioritySerializer(Priority.objects.all(), many=True).data
    return ok({"priority_list": {"rows": rows, "count": len(rows)},
               "rows": rows, "count": len(rows)})


def _feed_employee(employee):
    """The card feed reads `employee.first_name[0]` with no guard, so a name
    can never come back empty."""
    if employee is None:
        return {"id": None, "first_name": "Unknown", "last_name": "", "image": None}
    return {
        "id": employee.id,
        "first_name": employee.first_name or employee.display_name or "Unknown",
        "last_name": employee.last_name or "",
        "image": employee.image.url if employee.image else None,
    }


def _comment_entry(request, comment):
    files = list(comment.files.filter(is_deleted=False))
    urls = [request.build_absolute_uri(f.file.url) for f in files if f.file]
    return {
        "id": comment.id,
        "type": "comment",
        "comment": comment.body,
        "user_id": comment.employee.user_id if comment.employee else None,
        "employee_id": comment.employee_id,
        "employee": _feed_employee(comment.employee),
        "comment_file": [f.file.name for f in files if f.file],
        "comment_file_url": urls,
        "task_id": comment.task_id,
        "createdAt": comment.createdAt,
        "updatedAt": comment.updatedAt,
    }


def _action_entry(action):
    return {
        "id": f"a{action.id}",
        "type": "action",
        # No `comment` key at all: the feed treats an entry as a comment when
        # `comment === "" || comment`, so an empty string would render as one.
        "action": action.action,
        "detail": action.detail,
        "user_id": action.employee.user_id if action.employee else None,
        "employee_id": action.employee_id,
        "employee": _feed_employee(action.employee),
        "createdAt": action.createdAt,
        "updatedAt": action.updatedAt,
    }


@api_view(["GET"])
def task_actions(request):
    """The card's feed: comments and activity in one stream under `actions`.

    The drawer renders `data.actions`, telling the two apart by whether an
    entry carries a `comment` key.
    """
    task_id = request.query_params.get("task_id")

    actions = TaskAction.objects.select_related("employee")
    comments = TaskComment.objects.select_related("employee").prefetch_related("files")
    if task_id:
        actions = actions.filter(task_id=task_id)
        comments = comments.filter(task_id=task_id)
    if request.query_params.get("project_id"):
        actions = actions.filter(task__project_id=request.query_params["project_id"])
        comments = comments.filter(task__project_id=request.query_params["project_id"])

    entries = ([_comment_entry(request, c) for c in comments[:200]]
               + [_action_entry(a) for a in actions[:200]])
    entries.sort(key=lambda e: e["createdAt"])

    rows = TaskActionSerializer(actions[:200], many=True).data
    return ok({"actions": entries, "rows": rows, "count": len(entries)})


# --------------------------------------------------------------------------
# notes
# --------------------------------------------------------------------------

project_note_list = list_view(ProjectNote, ProjectNoteSerializer,
                              search=["title", "body"], sort=["title", "createdAt"],
                              filters=["project_id"])
project_note_collection = collection_view(ProjectNote, ProjectNoteSerializer, "note",
                                          label="note")
project_note_detail = detail_view(ProjectNote, ProjectNoteSerializer, "note", label="note")


# --------------------------------------------------------------------------
# time logs
# --------------------------------------------------------------------------

def _log_queryset(request):
    queryset = TimeLog.objects.select_related("employee", "project", "task")
    params = request.query_params
    if params.get("employee_id"):
        queryset = queryset.filter(employee_id=params["employee_id"])
    if params.get("project_id"):
        queryset = queryset.filter(project_id=params["project_id"])
    if params.get("from"):
        queryset = queryset.filter(date__gte=params["from"])
    if params.get("to"):
        queryset = queryset.filter(date__lte=params["to"])
    # The viewer picks a day with the calendar: year + 0-based month + day.
    if params.get("year") and params.get("day"):
        try:
            queryset = queryset.filter(
                date__year=int(params["year"]),
                date__month=int(params.get("month", 0)) + 1,
                date__day=int(params["day"]))
        except (TypeError, ValueError):
            pass
    term = (params.get("q") or "").strip()
    if term:
        queryset = queryset.filter(Q(employee__first_name__icontains=term)
                                   | Q(employee__last_name__icontains=term)
                                   | Q(employee__display_name__icontains=term)
                                   | Q(project__title__icontains=term))
    return filter_date_range(queryset, params, "date")


@api_view(["GET"])
def time_log_details(request):
    rows = TimeLogSerializer(_log_queryset(request), many=True).data
    total = sum(row["minutes"] for row in rows)
    return ok({"rows": rows, "count": len(rows), "totalminutes": total})


@api_view(["GET"])
def employee_wise_logs(request):
    rows = [
        {"employee_id": row["employee_id"],
         "employee_name": row["employee__display_name"] or
         f"{row['employee__first_name']} {row['employee__last_name']}".strip(),
         "totalminutes": row["totalminutes"], "entries": row["entries"]}
        for row in _log_queryset(request).values(
            "employee_id", "employee__display_name", "employee__first_name",
            "employee__last_name").annotate(
            totalminutes=Sum("minutes"), entries=Count("id")).order_by("-totalminutes")
    ]
    return ok({"rows": rows, "count": len(rows)})


def _project_totals(request):
    rows = [
        {"project_id": row["project_id"], "project_title": row["project__title"],
         "totalminutes": row["totalminutes"], "entries": row["entries"]}
        for row in _log_queryset(request).values("project_id", "project__title").annotate(
            totalminutes=Sum("minutes"), entries=Count("id")).order_by("-totalminutes")
    ]
    return {"rows": rows, "count": len(rows)}


@api_view(["GET"])
def project_wise_logs(request):
    totals = _project_totals(request)
    # `ProjectWiseLogs.js` reads `data.EmployeeTotalTimeLogs.length` unguarded.
    return ok({**totals, "EmployeeTotalTimeLogs": totals["rows"]})


@api_view(["GET"])
def task_wise_logs(request):
    rows = [
        {"task_id": row["task_id"], "task_title": row["task__title"] or "",
         "totalminutes": row["totalminutes"], "entries": row["entries"]}
        for row in _log_queryset(request).values("task_id", "task__title").annotate(
            totalminutes=Sum("minutes"), entries=Count("id")).order_by("-totalminutes")
    ]
    return ok({"rows": rows, "count": len(rows)})


@api_view(["GET"])
def project_time_spent(request):
    """Minutes per project, used by the pie chart."""
    return ok(_project_totals(request))


@api_view(["GET"])
def project_time_logs(request):
    """The project's Time Logs dialog.

    It publishes rows under `logs`, groups them by `date` and then by person,
    and sums `total_time_in_seconds` and `time_logged` (milliseconds).
    The date range arrives as `startDate`/`endDate` in `DD-MM-YY`.
    """
    queryset = _log_queryset(request)

    logs = []
    for row in queryset:
        seconds = int(row.minutes or 0) * 60
        person = row.employee
        who = {
            "id": person.id if person else None,
            "first_name": (person.first_name if person else "") or "User",
            "last_name": (person.last_name if person else "") or "",
            "image_url": person.image.url if person and person.image else None,
        }
        logs.append({
            "id": row.id,
            "date": row.date.isoformat() if row.date else None,
            "user": who,
            "employee": who,
            "project": {"id": row.project_id,
                        "title": row.project.title if row.project else ""},
            "task_id": row.task_id,
            "task_title": row.task.title if row.task else "",
            "total_time_in_seconds": seconds,
            "time_logged": seconds * 1000,
            "formatted_total_time": f"{seconds // 3600}h {(seconds % 3600) // 60}m",
            "note": row.note,
        })

    rows = TimeLogSerializer(queryset, many=True).data
    return ok({"logs": logs, "rows": rows, "count": len(logs)})


def _project_members(request):
    project_id = request.query_params.get("project_id")
    queryset = ProjectEmployee.objects.filter(is_active=True).select_related("employee")
    if project_id:
        queryset = queryset.filter(project_id=project_id)
    rows = [{"id": m.employee_id,
             "name": m.employee.display_name or m.employee.full_name,
             "first_name": m.employee.first_name, "last_name": m.employee.last_name}
            for m in queryset]
    return {"rows": rows, "count": len(rows)}


@api_view(["GET"])
def project_access_employees(request):
    """Employees on a given project, for its assignment dropdowns."""
    return ok(_project_members(request))


@api_view(["GET"])
def employee_by_project(request):
    """`/find-employee-name-from-project` — the card dialog's member picker.

    It reads `data.project[0].projectemployees` with no guard on the index, so
    the payload is a one-element list holding the project and its membership
    rows, each nesting the employee.
    """
    project_id = request.query_params.get("project_id")
    project = Project.objects.filter(pk=project_id).first() if project_id else None
    if project is None:
        return ok({"project": [], **_project_members(request)})

    members = ProjectEmployee.objects.filter(
        project=project, is_active=True).select_related("employee")
    payload = {
        **ProjectSerializer(project).data,
        "projectemployees": ProjectEmployeeSerializer(members, many=True).data,
    }
    return ok({"project": [payload], **_project_members(request)})


@api_view(["GET", "PUT", "DELETE"])
def task_or_list(request, pk):
    """`/task/{id}` means two things depending on the verb.

    GET treats the id as a project and returns its tasks; PUT and DELETE treat
    it as the task itself. That is how the client uses it, so the dispatch
    lives here rather than in the URL map.
    """
    if request.method == "GET":
        return task_list(request._request, pk)
    return task_detail(request._request, pk)


@api_view(["GET"])
def archived_list(request):
    """The archive drawer.

    It reads `data.board` and compares its length against `data.total` to
    decide whether to load more, so `total` is the unpaged count while
    `board` holds only the current page. Archived boards and tasks share the
    list; each row carries a `type` so the drawer can tell them apart.
    """
    project_id = request.query_params.get("project_id")
    tasks = Task.objects.filter(is_archive=True, is_deleted=False).select_related("priority", "board")
    if project_id:
        tasks = tasks.filter(project_id=project_id)

    term = (request.query_params.get("q") or "").strip()
    if term:
        tasks = tasks.filter(title__icontains=term)

    # The drawer renders every row through the Kanban card component, so each
    # one is a full task payload rather than a summary.
    rows = TaskSerializer(tasks.select_related("board"), many=True).data
    total = len(rows)

    try:
        page = max(int(request.query_params.get("page", 0)), 0)
        limit = min(max(int(request.query_params.get("limit", 10)), 1), 500)
    except (TypeError, ValueError):
        page, limit = 0, 10
    window = rows[: (page + 1) * limit]  # the drawer grows the page size

    return ok({"board": window, "total": total,
               "rows": window, "count": total})
