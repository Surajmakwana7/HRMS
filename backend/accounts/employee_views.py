"""Employee, department, role and dashboard endpoints.

Response keys are dictated by the recovered client:
  `/employee/`        listPath "data.rows"      -> {rows, count}
  `/employee/{id}`    onSuccess data.employee   -> {employee: {...}}
  `/show-department/` listPath "data.rows"      -> {rows, count}
  `/getDetails`       dashBoardData.data.count  -> {count: {...}}
  `/celebration`      data.birthDays / .joiningAnniversaries / .count
"""

from datetime import timedelta

from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.fields import ImageField
from rest_framework.generics import ListAPIView

from core.crud import ids_from
from core.envelope import fail, ok
from core.permissions import employee_of, may_see_employees
from core.views import SearchSortListView

from .models import Company, Department, Employee, Role, User
from .serializers import (
    CompanySerializer,
    DepartmentSerializer,
    EmployeeSerializer,
    RoleSerializer,
    UserSerializer,
)

CELEBRATION_WINDOW_DAYS = 7


def active_employees():
    return Employee.objects.filter(is_deleted=False).select_related(
        "company", "department", "role", "user")


# --------------------------------------------------------------------------
# employees
# --------------------------------------------------------------------------

class EmployeeListView(SearchSortListView):
    serializer_class = EmployeeSerializer
    search_fields = ["first_name", "last_name", "display_name", "email", "employee_code"]
    sort_fields = ["first_name", "last_name", "employee_code", "date_of_joining", "createdAt"]

    def get_queryset(self):
        queryset = active_employees()
        params = self.request.query_params
        if params.get("is_active") in ("true", "false"):
            queryset = queryset.filter(is_active=params["is_active"] == "true")
        if params.get("department_id"):
            queryset = queryset.filter(department_id=params["department_id"])
        if params.get("company_id"):
            queryset = queryset.filter(company_id=params["company_id"])
        # The Employees page's three dropdowns. An unset one arrives as the
        # literal text "null".
        if params.get("location") not in (None, "", "null", "undefined"):
            queryset = queryset.filter(company__slug=params["location"])
        if str(params.get("role") or "").isdigit():
            queryset = queryset.filter(role_id=params["role"])
        if str(params.get("department") or "").isdigit():
            queryset = queryset.filter(department_id=params["department"])

        # The Add Employee picker asks for everyone *not* already on the
        # project; `include` is the mirror of it.
        project_id = params.get("project_id")
        mode = params.get("project_emp_type")
        if project_id and mode in ("exclude", "include"):
            from projects.models import ProjectEmployee

            member_ids = ProjectEmployee.objects.filter(
                project_id=project_id, is_active=True).values_list(
                "employee_id", flat=True)
            if mode == "exclude":
                queryset = queryset.exclude(pk__in=member_ids)
            else:
                queryset = queryset.filter(pk__in=member_ids)
        return queryset


# What an employee may change on their own record.
#
# An allowlist, not a denylist: this endpoint writes straight through a
# ModelSerializer with `exclude`, so anything not named here is HR-only and a
# field added to the model later is closed by default rather than open. It
# was open — `role` is on this model, and roles carry the access flags, so
# `PUT /employee/<own id> {"role_id": 1}` made the caller an Administrator.
SELF_EDITABLE_FIELDS = {
    "technologies",
    "personal_email", "contact_number", "emergency_contact_number",
    "date_of_birth", "gender",
    "office_skype", "personal_skype", "slack_personal_id",
}


@api_view(["GET", "PUT", "DELETE"])
def employee_detail(request, pk):
    from core.permissions import may_see_employees

    raw = str(pk).strip()
    # Several screens fire once before `getUserData` resolves and send the
    # literal "undefined". This must fail rather than succeed emptily: a
    # second, empty 200 would overwrite the record the page already loaded.
    if not raw.isdigit():
        return fail("No employee was given.", 400)

    employee = active_employees().filter(pk=int(raw)).first()
    if employee is None:
        return fail("Employee not found.", 404)

    viewer = getattr(request.user, "employee", None)
    is_self = viewer is not None and viewer.id == employee.id
    if not is_self and not may_see_employees(request):
        # An employee record carries personal data — contact numbers, date of
        # birth, salary dates. Without people access you only get your own.
        return fail("You do not have permission to view this employee.", 403)

    if request.method == "GET":
        data = EmployeeSerializer(employee).data
        # The Technology tab reads `data.technologies` straight off the body,
        # while every other screen reads `data.employee`. Publish both.
        return ok({"employee": data,
                   "technologies": data.get("technologies", ""),
                   "primary_technology": data.get("primary_technology", "")})

    if request.method == "DELETE":
        if not may_see_employees(request):
            return fail("You do not have permission to delete an employee.", 403)
        # Soft delete: the original keeps records for attendance history, and
        # `is_deleted` is a column the client already filters on.
        employee.is_deleted = True
        employee.is_active = False
        employee.save(update_fields=["is_deleted", "is_active", "updatedAt"])
        return ok(message="Employee deleted successfully.")

    payload = dict(request.data)
    if not may_see_employees(request):
        # Self-edit. Anything outside the allowlist is dropped rather than
        # rejected, because the Technology screen sends `primary_technology`
        # on every save and only an admin is meant to set it — failing the
        # whole request would break a save the employee is entitled to make.
        refused = sorted(set(payload) - SELF_EDITABLE_FIELDS)
        payload = {k: v for k, v in payload.items() if k in SELF_EDITABLE_FIELDS}
        if refused and not payload:
            return fail("You may not change those details. Ask HR.", 403)

    serializer = EmployeeSerializer(employee, data=payload, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    data = serializer.data
    return ok({"employee": data,
               "technologies": data.get("technologies", ""),
               "primary_technology": data.get("primary_technology", "")},
              message="Employee updated successfully.")


@api_view(["PUT"])
def upload_image(request, pk):
    employee = active_employees().filter(pk=pk).first()
    if employee is None:
        return fail("Employee not found.", 404)
    if not may_see_employees(request) and employee_of(request) != employee:
        return fail("You may only change your own photo.", 403)
    image = request.FILES.get("image") or request.FILES.get("file")
    if image is None:
        return fail("No image was uploaded.")
    try:
        ImageField().to_internal_value(image)
    except ValidationError:
        return fail("Upload a PNG or JPG image.")
    employee.image = image
    employee.save(update_fields=["image", "updatedAt"])
    return ok({"employee": EmployeeSerializer(employee).data},
              message="Image uploaded successfully.")


@api_view(["GET"])
def employee_with_name(_request):
    """Lightweight rows for the name dropdowns.

    `onSuccess: (data) => data.employee` puts the array straight into redux
    state, and the callers then `.map` it reading `first_name`/`last_name`,
    so those keys are what the payload must carry.
    """
    rows = [
        {"id": e.id, "first_name": e.first_name, "last_name": e.last_name,
         "name": e.display_name or e.full_name, "email": e.email,
         "employee_code": e.employee_code}
        for e in active_employees().filter(is_active=True)
    ]
    return ok({"employee": rows, "rows": rows, "count": len(rows)})


@api_view(["GET"])
def find_employee_by_easy_time_id(_request, pk):
    employee = active_employees().filter(easy_time_id=str(pk)).first()
    if employee is None:
        return fail("No employee matches that device id.", 404)
    return ok({"employee": EmployeeSerializer(employee).data})


@api_view(["GET"])
def celebration(_request):
    """Birthdays and joining anniversaries inside the next week.

    Compared on month/day so the year of birth or joining is irrelevant.
    """
    today = timezone.localdate()
    window = [today + timedelta(days=offset) for offset in range(CELEBRATION_WINDOW_DAYS)]
    month_days = {(d.month, d.day) for d in window}

    birthdays, anniversaries = [], []
    for employee in active_employees().filter(is_active=True):
        data = EmployeeSerializer(employee).data
        if employee.date_of_birth and (
            employee.date_of_birth.month, employee.date_of_birth.day) in month_days:
            birthdays.append(data)
        if employee.date_of_joining and (
            employee.date_of_joining.month, employee.date_of_joining.day) in month_days:
            anniversaries.append(data)

    return ok({
        "birthDays": birthdays,
        "joiningAnniversaries": anniversaries,
        "count": len(birthdays) + len(anniversaries),
    })


# --------------------------------------------------------------------------
# departments, roles, companies
# --------------------------------------------------------------------------

class DepartmentListView(SearchSortListView):
    serializer_class = DepartmentSerializer
    queryset = Department.objects.filter(is_active=True)
    search_fields = ["name"]
    sort_fields = ["name", "createdAt"]


@api_view(["POST", "DELETE"])
def department_collection(request):
    """`/department` takes both the create and the delete.

    The client deletes with DELETE /department and the id in the body, not in
    the path, so both verbs share one route."""
    # Roles carry the access flags and departments feed the org chart, so
    # both are HR structure, not something an employee edits.
    if not may_see_employees(request):
        return fail("You do not have permission to change departments.", 403)

    if request.method == "DELETE":
        ids = ids_from(request)
        if not Department.objects.filter(pk__in=ids, is_active=True).update(is_active=False):
            return fail("Department not found.", 404)
        # The list splices rows out by `deleted_id`.
        return ok({"deleted_id": ids}, message="Department deleted successfully.")

    serializer = DepartmentSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return ok({"department": serializer.data}, message="Department added successfully.")


@api_view(["PUT"])
def update_department(request, pk):
    # Roles carry the access flags and departments feed the org chart, so
    # both are HR structure, not something an employee edits.
    if not may_see_employees(request):
        return fail("You do not have permission to change departments.", 403)

    department = Department.objects.filter(pk=pk).first()
    if department is None:
        return fail("Department not found.", 404)
    serializer = DepartmentSerializer(department, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return ok({"department": serializer.data}, message="Department updated successfully.")


class RoleListView(SearchSortListView):
    serializer_class = RoleSerializer
    queryset = Role.objects.filter(is_active=True)
    search_fields = ["name"]
    sort_fields = ["name", "createdAt"]


class ParentRoleListView(ListAPIView):
    serializer_class = RoleSerializer
    pagination_class = None
    queryset = Role.objects.filter(is_active=True, parent__isnull=True)


@api_view(["POST", "DELETE"])
def role_collection(request):
    """`/role` takes both the create and the delete (id in the body)."""
    # Roles carry the access flags and departments feed the org chart, so
    # both are HR structure, not something an employee edits.
    if not may_see_employees(request):
        return fail("You do not have permission to change roles.", 403)

    if request.method == "DELETE":
        ids = ids_from(request)
        if not Role.objects.filter(pk__in=ids, is_active=True).update(is_active=False):
            return fail("Role not found.", 404)
        # The role list does `parseInt(deleted_id)`.
        return ok({"deleted_id": ids}, message="Role deleted successfully.")

    serializer = RoleSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    # The client splices the new row in from `add_role`.
    return ok({"role": serializer.data, "add_role": [serializer.data]},
              message="Role added successfully.")


@api_view(["PUT"])
def update_role(request, pk):
    # Roles carry the access flags and departments feed the org chart, so
    # both are HR structure, not something an employee edits.
    if not may_see_employees(request):
        return fail("You do not have permission to change roles.", 403)

    role = Role.objects.filter(pk=pk).first()
    if role is None:
        return fail("Role not found.", 404)
    serializer = RoleSerializer(role, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return ok({"role": serializer.data}, message="Role updated successfully.")


class CompanyListView(SearchSortListView):
    serializer_class = CompanySerializer
    queryset = Company.objects.filter(is_active=True)
    search_fields = ["name"]
    sort_fields = ["name", "createdAt"]


# --------------------------------------------------------------------------
# users
# --------------------------------------------------------------------------

class UserListView(SearchSortListView):
    serializer_class = UserSerializer
    queryset = User.objects.filter(is_active=True).select_related("employee")
    search_fields = ["username", "email"]
    sort_fields = ["username", "createdAt"]


@api_view(["GET", "PUT", "DELETE"])
def user_detail(request, pk):
    user = User.objects.filter(pk=pk).first()
    if user is None:
        return fail("User not found.", 404)

    from core.permissions import may_see_employees

    viewer = getattr(request, "user", None)
    is_self = viewer is not None and getattr(viewer, "id", None) == user.id
    privileged = may_see_employees(request)

    # A user account is only yours to read or change. Without people access
    # you may not touch anyone else's, and you may never grant yourself a
    # privilege: `is_admin` unlocks every other permission gate in the app.
    if not privileged and not is_self:
        return fail("You may only change your own account.", 403)

    if request.method == "GET":
        return ok({"user": UserSerializer(user).data})
    if request.method == "DELETE":
        if not privileged:
            return fail("You do not have permission to delete a user.", 403)
        user.is_active = False
        user.save(update_fields=["is_active", "updatedAt"])
        return ok(message="User deleted successfully.")

    PRIVILEGE_FIELDS = {"is_admin", "type"}
    for field in ("email", "type", "is_admin", "is_submit"):
        if field not in request.data:
            continue
        if field in PRIVILEGE_FIELDS and not privileged:
            return fail("You do not have permission to change that.", 403)
        setattr(user, field, request.data[field])

    if request.data.get("password"):
        # Changing someone else's password is an account takeover; only
        # people access may do it, and only for another account.
        if not is_self and not privileged:
            return fail("You may only change your own password.", 403)
        user.set_password(request.data["password"])

    user.save()
    return ok({"user": UserSerializer(user).data}, message="User updated successfully.")


@api_view(["PUT"])
def user_flag_manage(request, pk):
    """Change account flags. `pk` is the **employee** id: every caller is an
    employee screen. A login with no employee record is matched by its own id."""
    user = User.objects.filter(employee__pk=pk).first() \
        or User.objects.filter(pk=pk, employee__isnull=True).first()
    if user is None:
        return fail("User not found.", 404)

    from core.permissions import may_see_employees

    viewer = getattr(request, "user", None)
    is_self = viewer is not None and getattr(viewer, "id", None) == user.id
    privileged = may_see_employees(request)
    if not privileged and not is_self:
        return fail("You may only change your own account.", 403)

    # The employee screens send inverted strings for these two: "0" is yes to
    # "is this person enabled?" and "1" is no (see EmployeeUserFlagSerializer).
    values = {}
    for flag in ("is_admin", "is_login", "is_forgot", "is_submit", "is_active"):
        if flag in request.data:
            raw = request.data[flag]
            if flag == "is_active" and str(raw) in ("0", "1"):
                values[flag] = str(raw) == "0"
            else:
                values[flag] = str(raw).lower() in ("true", "1")
    if request.data.get("type"):
        values["type"] = request.data["type"]
    left_on = request.data.get("company_left_date")
    if not values and "is_deleted" not in request.data:
        return fail("No supported flag was provided.")

    # These decide who may do what, and whether an account works at all —
    # never self-serve.
    if not privileged and ({"is_admin", "is_active", "type"} & set(values)
                           or "is_deleted" in request.data or left_on):
        return fail("You do not have permission to change that.", 403)

    for field, value in values.items():
        setattr(user, field, value)
    user.save(update_fields=[*values, "updatedAt"])

    employee = getattr(user, "employee", None)
    if employee is not None and privileged:
        if "is_active" in values:
            employee.is_active = values["is_active"]
        if left_on:
            employee.company_left_date = str(left_on)[:10]
        employee.save()
    return ok({"user": UserSerializer(user).data}, message="Updated successfully.")


# --------------------------------------------------------------------------
# dashboard
# --------------------------------------------------------------------------

@api_view(["GET"])
def dashboard_details(request):
    """`/getDetails` -> {count: {...}}.

    The client hides a card whose count is 0, so a slice that is not relevant
    to this user simply does not render. The `*Personal` figures drive the
    employee-only dashboard: "My Projects" and "This Month's Leaves".
    """
    user = request.user
    employee_id = getattr(getattr(user, "employee", None), "id", None)
    today = timezone.localdate()

    counts = {
        "employeeCount": active_employees().filter(is_active=True).count(),
        "departmentCount": Department.objects.filter(is_active=True).count(),
        "projectCount": 0,
        "projectCountPersonal": 0,
        "leaveCount": 0,
        "leaveCountPersonal": 0,
        "appliedLeaveCount": 0,
        "extraDayCount": 0,
        "interviewCount": 0,
    }

    from projects.models import Project, ProjectEmployee

    counts["projectCount"] = Project.objects.filter(is_active=True,
                                                    is_archive=False).count()
    if employee_id:
        counts["projectCountPersonal"] = ProjectEmployee.objects.filter(
            employee_id=employee_id, is_active=True,
            project__is_active=True).count()

    from leave.models import STATUS_APPROVED, STATUS_REQUEST, Leave

    counts["leaveCount"] = Leave.objects.filter(
        is_deleted=False, leave_status=STATUS_REQUEST).count()
    if employee_id:
        # "This Month's Leaves" counts days taken this month, not requests
        # pending — the card sits next to the leave balance in the user's head.
        month_leaves = Leave.objects.filter(
            employee_id=employee_id, is_deleted=False,
            leave_status=STATUS_APPROVED,
            leave_date__year=today.year, leave_date__month=today.month)
        counts["leaveCountPersonal"] = month_leaves.count()
        counts["appliedLeaveCount"] = Leave.objects.filter(
            employee_id=employee_id, is_deleted=False,
            leave_status=STATUS_REQUEST).count()

    from core.permissions import may_see_interviews
    from recruitment.models import Interview

    if may_see_interviews(request):
        counts["interviewCount"] = Interview.objects.filter(
            is_deleted=False, interview_date=today).count()

    return ok({"count": counts})


@api_view(["GET"])
def absentees(_request):
    """Employees with no punch today. Returns an empty set until the
    attendance slice exists; the dashboard card hides itself on 0."""
    return ok({"rows": [], "totalcount": 0, "count": 0})


@api_view(["POST"])
def add_slack_id(request):
    employee = active_employees().filter(pk=request.data.get("employee_id")).first()
    if employee is None:
        return fail("Employee not found.", 404)
    employee.slack_id = request.data.get("slack_id") or ""
    employee.slack_personal_id = request.data.get("slack_personal_id") or ""
    employee.save(update_fields=["slack_id", "slack_personal_id", "updatedAt"])
    return ok({"employee": EmployeeSerializer(employee).data},
              message="Slack id saved successfully.")


@api_view(["POST"])
def technical_employee_view(request):
    """Who is working on what right now. The screen reads `data.employee`."""
    from attendance.models import DIRECTION_IN, Punch, WorkingSession
    from core.permissions import _role_flag, may_see_employees

    if not may_see_employees(request) and not _role_flag(request, "is_techinal_employee_view"):
        return fail("You do not have permission to view this.", 403)

    params = request.data
    queryset = active_employees().filter(is_active=True).select_related("company")
    # Without any department marked technical, everyone is listed.
    if Department.objects.filter(is_active=True, is_technical_department=True).exists():
        queryset = queryset.filter(department__is_technical_department=True)
    if params.get("department_ids"):
        queryset = queryset.filter(department_id__in=params["department_ids"])
    if params.get("location") not in (None, "", "null", "none"):
        queryset = queryset.filter(company__slug=params["location"])
    term = str(params.get("q") or "").strip()
    if term:
        queryset = queryset.filter(
            Q(first_name__icontains=term) | Q(last_name__icontains=term)
            | Q(display_name__icontains=term) | Q(primary_technology__icontains=term))

    people = list(queryset)
    ids = [e.id for e in people]
    sessions = {w.employee_id: w for w in WorkingSession.objects.filter(
        employee_id__in=ids, ended_at__isnull=True).select_related("project")
        .order_by("started_at")}
    first_in = {}
    for punch in Punch.objects.filter(
            employee_id__in=ids, direction=DIRECTION_IN,
            punched_at__date=timezone.localdate()).order_by("punched_at"):
        first_in.setdefault(punch.employee_id, punch.punched_at)

    rows = []
    for e in people:
        session = sessions.get(e.id)
        rows.append({
            "id": e.id, "employee_id": e.id, "first_name": e.first_name,
            "last_name": e.last_name, "employee_name": e.full_name or e.display_name,
            "primary_technology": e.primary_technology,
            "project_id": session.project_id if session else None,
            "project_name": session.project.title if session and session.project else "",
            "location": e.company.slug if e.company else "",
            "first_punch_in": first_in.get(e.id),
            "punch_in": session.started_at if session else None,
        })
    key = params.get("order_by")
    if key not in ("employee_name", "primary_technology", "project_name", "location"):
        key = "employee_name"
    rows.sort(key=lambda r: str(r[key]).lower(), reverse=params.get("sort_by") == "desc")

    try:
        page, limit = max(int(params.get("page") or 0), 0), int(params.get("limit") or 100)
    except (TypeError, ValueError):
        page, limit = 0, 100
    shown = rows[page * limit:(page + 1) * limit]
    return ok({"employee": shown, "rows": shown, "count": len(rows)})


@api_view(["GET"])
def project_access_employee(_request):
    queryset = active_employees().filter(is_active=True).filter(
        Q(role__is_access_to_project=True) | Q(user__is_admin=True))
    rows = EmployeeSerializer(queryset, many=True).data
    # The project and time-log screens map over `data.employee_list` without
    # guarding the key, so it is always present.
    return ok({"employee_list": rows, "rows": rows, "count": len(rows)})


class DeletedEmployeeListView(SearchSortListView):
    """The "Archived" tab on the employee screen."""

    serializer_class = EmployeeSerializer
    search_fields = ["first_name", "last_name", "display_name", "email", "employee_code"]
    sort_fields = ["first_name", "employee_code", "company_left_date", "createdAt"]

    def get_queryset(self):
        from core.permissions import may_see_employees

        # An archived employee record still carries personal data.
        if not may_see_employees(self.request):
            return Employee.objects.none()
        return Employee.objects.filter(is_deleted=True).select_related(
            "company", "department", "role", "user")


@api_view(["POST"])
def senior_role_list(request):
    """Roles above the one given, so a junior cannot be made their own senior."""
    role = Role.objects.filter(pk=request.data.get("role_id")).first()
    queryset = Role.objects.filter(is_active=True)
    if role is not None:
        queryset = queryset.exclude(pk=role.pk)
    rows = RoleSerializer(queryset, many=True).data
    return ok({"rows": rows, "count": len(rows)})


@api_view(["POST", "PUT"])
def assign_senior(request):
    """Set an employee's reporting line.

    Rejects a cycle: making A report to B when B already reports (directly or
    not) to A would make the org chart recurse forever.
    """
    # Roles carry the access flags and departments feed the org chart, so
    # both are HR structure, not something an employee edits.
    if not may_see_employees(request):
        return fail("You do not have permission to change reporting lines.", 403)

    employee = active_employees().filter(pk=request.data.get("employee_id")).first()
    if employee is None:
        return fail("Employee not found.", 404)

    senior_id = request.data.get("senior_id") or None
    if senior_id and int(senior_id) == employee.id:
        return fail("An employee cannot report to themselves.")

    if senior_id and _reports_to(int(senior_id), employee.id):
        return fail("That would create a reporting loop.")

    from projects.models import ProjectEmployee

    updated = ProjectEmployee.objects.filter(employee=employee).update(senior_id=senior_id)
    return ok({"updated": updated}, message="Senior assigned successfully.")


def _reports_to(employee_id, ancestor_id, depth=0):
    """True when `employee_id` already sits under `ancestor_id`."""
    if depth > 20:  # a malformed chain must not spin forever
        return False
    from projects.models import ProjectEmployee

    seniors = ProjectEmployee.objects.filter(employee_id=employee_id).values_list(
        "senior_id", flat=True)
    for senior_id in seniors:
        if senior_id is None:
            continue
        if senior_id == ancestor_id or _reports_to(senior_id, ancestor_id, depth + 1):
            return True
    return False


@api_view(["GET"])
def get_assign_senior(_request, pk):
    from projects.models import ProjectEmployee

    rows = [
        {"project_id": m.project_id, "employee_id": m.employee_id,
         "senior_id": m.senior_id,
         "senior_name": (m.senior.display_name or m.senior.full_name) if m.senior else ""}
        for m in ProjectEmployee.objects.filter(employee_id=pk).select_related("senior")
    ]
    return ok({"rows": rows, "count": len(rows)})


@api_view(["POST"])
def create_user(request):
    """Create a login, and the employee record behind it.

    The two are made together because every screen reaches the employee
    through `user.employee`; a user without one renders a blank profile.
    """
    username = (request.data.get("username") or "").strip()
    if not username:
        return fail("A username is required.")
    if User.objects.filter(username__iexact=username).exists():
        return fail("That username is already taken.")

    password = request.data.get("password") or ""
    if len(password) < 8:
        return fail("Password must be at least 8 characters.")

    # Everything else on the form belongs to the employee record. Blank dates
    # and pickers arrive as "", which the serializer would reject.
    details = {k: v for k, v in request.data.items()
               if v not in ("", None) and k not in ("id", "user", "user_id", "image")}
    record = EmployeeSerializer(data=details)
    record.is_valid(raise_exception=True)

    with transaction.atomic():
        user = User.objects.create_user(
            username=username, password=password,
            email=request.data.get("email") or "",
            type=request.data.get("type") or "employee",
            is_admin=str(request.data.get("is_admin")).lower() in ("true", "1"),
            is_submit=bool(request.data.get("is_submit", True)),
        )
        record.save(user=user)
    return ok({"user": UserSerializer(user).data}, message="User added successfully.")


@api_view(["POST"])
def user_join(request):
    """A new joiner setting their own password from an invite token."""
    token = request.data.get("token") or ""
    user = User.objects.filter(reset_token=token).first() if token else None
    if user is None:
        return fail("This invitation is invalid or has expired.", 410)

    password = request.data.get("password") or ""
    if len(password) < 8:
        return fail("Password must be at least 8 characters.")

    user.set_password(password)
    user.reset_token = ""
    user.reset_token_expires_at = None
    user.is_forgot = False
    user.save()
    return ok({"user": UserSerializer(user).data}, message="Welcome aboard.")


@api_view(["PUT"])
def submit_form(request):
    """Mark the new-joiner form complete, which unlocks the rest of the app."""
    user = request.user
    user.is_submit = True
    user.save(update_fields=["is_submit", "updatedAt"])
    return ok({"user": UserSerializer(user).data}, message="Details submitted successfully.")


@api_view(["POST"])
def invite_user(request):
    """Issue a join token for an employee.

    Delivery is a deployment concern, so the token is returned and logged
    rather than emailed.
    """
    import secrets
    from datetime import timedelta

    from django.utils import timezone as tz

    employees = active_employees()
    if request.data.get("employee_id"):
        employee = employees.filter(pk=request.data["employee_id"]).first()
    else:
        # The Add Employee form identifies the new login by username.
        employee = employees.filter(
            user__username=request.data.get("userName") or "").first()
    if employee is None or employee.user is None:
        return fail("That employee has no login to invite.", 404)

    employee.user.reset_token = secrets.token_urlsafe(32)
    employee.user.reset_token_expires_at = tz.now() + timedelta(days=7)
    employee.user.save(update_fields=["reset_token", "reset_token_expires_at"])
    print(f"[invite] {employee.user.username}: /user-join?token={employee.user.reset_token}")
    return ok(message="Invitation sent.")
