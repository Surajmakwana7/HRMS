"""Who may see what.

The client renders several dashboard widgets with no permission check of its
own — the absentee list and the interview pipeline appear whenever the API
returns rows. The reference employee account sees neither, so the scoping has
to happen here. It is also the right place for it: absentee names and
candidate records are not an intern's business.
"""


def employee_of(request):
    return getattr(request.user, "employee", None)


def _role_flag(request, flag):
    user = getattr(request, "user", None)
    if user is None or not user.is_authenticated:
        return False
    if getattr(user, "is_admin", False):
        return True
    employee = getattr(user, "employee", None)
    role = getattr(employee, "role", None)
    return bool(getattr(role, flag, False) or getattr(role, "is_super_role", False))


def is_admin(request):
    """An admin user or a super role: the client's `is_admin_role`."""
    return _role_flag(request, "is_super_role")


def may_see_employees(request):
    return _role_flag(request, "is_access_to_employee")


def may_see_interviews(request):
    return _role_flag(request, "is_access_to_interview")


def may_see_projects(request):
    return _role_flag(request, "is_access_to_project")


def may_see_departments(request):
    return _role_flag(request, "is_access_to_department")


def may_see_roles(request):
    return _role_flag(request, "is_access_to_roles")


def may_see_incidents(request):
    return _role_flag(request, "is_access_to_incident")


def may_see_project(request, project_id):
    """Project work is visible to the people on that project.

    People access sees everything; otherwise membership decides. A board
    carries task titles, comments and time logs, so this is the gate for the
    per-project reads and writes.
    """
    if may_see_employees(request) or may_see_projects(request):
        return True
    viewer = employee_of(request)
    if viewer is None or not str(project_id).strip().isdigit():
        return False

    from projects.models import ProjectEmployee

    return ProjectEmployee.objects.filter(
        project_id=int(project_id), employee=viewer, is_active=True).exists()


def may_see_task(request, task):
    if task is None:
        return False
    project_id = getattr(task, "project_id", None) \
        or getattr(getattr(task, "board", None), "project_id", None)
    return may_see_project(request, project_id)
