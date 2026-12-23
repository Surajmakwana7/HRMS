from rest_framework import serializers

from .models import Company, Department, Employee, Role, User


class EmployeeBriefSerializer(serializers.ModelSerializer):
    """The nested `user.employee` object the layout reads on every page."""

    user_id = serializers.IntegerField(source="user.id", read_only=True, default=None)
    # The client treats `company_id` as a location **slug**, not a number:
    # the form's location picker offers ahmedabad / rajkot / work_from_home.
    company_id = serializers.SlugRelatedField(source="company", slug_field="slug",
                                              read_only=True)
    is_admin = serializers.BooleanField(source="user.is_admin", read_only=True, default=False)
    image = serializers.SerializerMethodField()
    punch_in_time = serializers.SerializerMethodField()
    first_punch_In = serializers.SerializerMethodField()

    # The personal-details form seeds its Role and Department pickers from
    # `user.employee.role_id` / `department_id`, so the brief carries them.
    role_id = serializers.IntegerField(read_only=True, default=None)
    department_id = serializers.IntegerField(read_only=True, default=None)

    class Meta:
        model = Employee
        fields = [
            "id", "user_id", "company_id", "email", "first_name", "last_name",
            "image", "is_admin", "is_sandwich_blacklisted", "role_id",
            "department_id", "notice_period_start_date", "punch_in_time",
            "first_punch_In",
        ]

    def get_image(self, obj):
        return obj.image.url if obj.image else None

    def get_punch_in_time(self, obj):
        """Today's first punch in, or null when they have not punched yet."""
        punch = self._first_punch_today(obj)
        return punch.punched_at.isoformat() if punch else None

    def get_first_punch_In(self, obj):
        """True when no punch has been recorded today.

        The "My Projects" checkbox branches on this: with no punch yet, ticking
        a project opens the punch-in dialog to collect a start time instead of
        switching silently.
        """
        return self._first_punch_today(obj) is None

    def _first_punch_today(self, obj):
        cached = getattr(obj, "_first_punch_cache", "missing")
        if cached != "missing":
            return cached

        from datetime import datetime, time

        from django.utils import timezone

        from attendance.models import DIRECTION_IN, Punch

        start = timezone.make_aware(
            datetime.combine(timezone.localdate(), time.min))
        punch = Punch.objects.filter(
            employee=obj, punched_at__gte=start, direction=DIRECTION_IN
        ).order_by("punched_at").first()
        obj._first_punch_cache = punch
        return punch


class EmployeeUserFlagSerializer(serializers.ModelSerializer):
    """The nested `user` the employee pickers read.

    `is_active` is a **string** here, not a boolean: the Add Employee dialog
    tests `employee.user?.is_active === "0"` before listing a person, so "0"
    means selectable and "1" means not.
    """

    is_active = serializers.SerializerMethodField()

    # The edit form also reads the role off the employee's nested user.
    role_id = serializers.IntegerField(source="employee.role_id", read_only=True,
                                       default=None)

    class Meta:
        model = User
        fields = ["id", "username", "email", "is_active", "is_admin", "role_id"]

    def get_is_active(self, obj):
        return "0" if obj.is_active else "1"


class EmployeeSerializer(serializers.ModelSerializer):
    user = EmployeeUserFlagSerializer(read_only=True)
    user_id = serializers.IntegerField(source="user.id", read_only=True, default=None)
    company_id = serializers.SlugRelatedField(
        source="company", slug_field="slug", queryset=Company.objects.all(),
        required=False, allow_null=True)
    department_id = serializers.PrimaryKeyRelatedField(
        source="department", queryset=Department.objects.all(), required=False, allow_null=True)
    role_id = serializers.PrimaryKeyRelatedField(
        source="role", queryset=Role.objects.all(), required=False, allow_null=True)
    tenure = serializers.IntegerField(source="tenure_days", read_only=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Employee
        exclude = ["company", "department", "role"]

    def get_image_url(self, obj):
        return obj.image.url if obj.image else None


class UserSerializer(serializers.ModelSerializer):
    """Shape required by `/getuser`.

    Every `is_access_to_*` flag is flattened off the role because the client
    reads them straight off `user`, e.g. `getUserData?.data?.user?.is_admin`.
    """

    employee = EmployeeBriefSerializer(read_only=True)
    employee_id = serializers.IntegerField(source="employee.id", read_only=True, default=None)
    image_url = serializers.SerializerMethodField()
    is_super_role = serializers.SerializerMethodField()
    only_employee_view = serializers.SerializerMethodField()
    in_probation = serializers.SerializerMethodField()
    # "Punched in", not "signed in": the header's punch button reads it. It
    # follows today's last punch, so it always agrees with the punch endpoints.
    is_login = serializers.SerializerMethodField()
    punched_in_at = serializers.SerializerMethodField()
    working_project = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "type", "employee", "employee_id", "image_url",
            "is_admin", "is_login", "is_forgot", "is_submit", "in_probation",
            "is_super_role", "only_employee_view", "punched_in_at", "working_project",
        ]

    def _open_punch(self, obj):
        """Today's last punch when it is an "in", otherwise None."""
        from attendance.models import DIRECTION_IN
        from attendance.views import last_punch_today

        employee = getattr(obj, "employee", None)
        punch = last_punch_today(employee.id) if employee else None
        return punch if punch and punch.direction == DIRECTION_IN else None

    def get_is_login(self, obj):
        return self._open_punch(obj) is not None

    def get_punched_in_at(self, obj):
        punch = self._open_punch(obj)
        return punch.punched_at.isoformat() if punch else None

    def get_working_project(self, obj):
        """Title of the project being worked on, while punched in."""
        from attendance.models import WorkingSession

        if self._open_punch(obj) is None:
            return None
        session = WorkingSession.objects.filter(
            employee_id=obj.employee.id, ended_at__isnull=True,
            project__isnull=False).select_related("project").first()
        return session.project.title if session else None

    def _role(self, obj):
        employee = getattr(obj, "employee", None)
        return getattr(employee, "role", None)

    def get_image_url(self, obj):
        employee = getattr(obj, "employee", None)
        return employee.image.url if employee and employee.image else None

    def get_is_super_role(self, obj):
        role = self._role(obj)
        return bool(role and role.is_super_role)

    def get_only_employee_view(self, obj):
        role = self._role(obj)
        return bool(role and role.only_employee_view)

    def get_in_probation(self, obj):
        employee = getattr(obj, "employee", None)
        return bool(employee and employee.in_probation)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        role = self._role(instance)
        for flag in ("is_access_to_dashboard", "is_access_to_department", "is_access_to_employee",
                     "is_access_to_incident", "is_access_to_interview", "is_access_to_project",
                     "is_access_to_roles", "is_access_to_settings",
                     "is_access_to_leaveDetails", "is_access_to_leaveCalendar",
                     "is_techinal_employee_view"):
            # An admin without a role record still needs the whole menu.
            data[flag] = bool(getattr(role, flag, False)) or instance.is_admin
        data["is_admin_role"] = instance.is_admin or bool(role and role.is_super_role)
        data["role_name"] = role.name if role else ""
        return data


class CompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = "__all__"


class DepartmentSerializer(serializers.ModelSerializer):
    company_id = serializers.SlugRelatedField(
        source="company", slug_field="slug", queryset=Company.objects.all(),
        required=False, allow_null=True)
    # Dropdowns label options from `department_name`, not `name`.
    department_name = serializers.CharField(source="name")

    class Meta:
        model = Department
        exclude = ["company", "name"]

    def to_representation(self, instance):
        return {**super().to_representation(instance), "name": instance.name}


class RoleSerializer(serializers.ModelSerializer):
    parent_id = serializers.PrimaryKeyRelatedField(
        source="parent", queryset=Role.objects.all(), required=False, allow_null=True)
    # Dropdowns label options from `role_name`, not `name`.
    role_name = serializers.CharField(source="name")

    class Meta:
        model = Role
        exclude = ["parent", "name"]

    def to_representation(self, instance):
        parent = instance.parent
        return {**super().to_representation(instance), "name": instance.name,
                # The table and the edit dialog both read `parent.role_name`.
                "parent": {"id": parent.id, "role_name": parent.name} if parent else None}
