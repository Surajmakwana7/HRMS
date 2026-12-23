"""Identity and employee records.

Field names are taken from what the recovered client reads and writes
(`pages/Emplyoee/AddEmplyoee.js`, `EditEmployee.js`, `APIs/user.js` and the
`getUserData?.data?.user?...` accesses across the layout). Types and
nullability are inferred: the original schema was not available.
"""

from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class TimeStamped(models.Model):
    # The client sorts lists with `order_by=createdAt`, so the column names are
    # camelCase on purpose and must not be renamed.
    createdAt = models.DateTimeField(auto_now_add=True, db_column="createdAt")
    updatedAt = models.DateTimeField(auto_now=True, db_column="updatedAt")

    class Meta:
        abstract = True


class Company(TimeStamped):
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=120, unique=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Department(TimeStamped):
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True, default="")
    is_technical_department = models.BooleanField(default=False)
    company = models.ForeignKey(Company, null=True, blank=True, on_delete=models.SET_NULL,
                                related_name="departments")
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Role(TimeStamped):
    name = models.CharField(max_length=120)
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL,
                               related_name="children")
    is_active = models.BooleanField(default=True)

    # Per-area flags; the header and menus branch on these directly.
    is_access_to_dashboard = models.BooleanField(default=False)
    is_access_to_department = models.BooleanField(default=False)
    is_access_to_employee = models.BooleanField(default=False)
    is_access_to_incident = models.BooleanField(default=False)
    is_access_to_interview = models.BooleanField(default=False)
    is_access_to_project = models.BooleanField(default=False)
    is_access_to_roles = models.BooleanField(default=False)
    is_super_role = models.BooleanField(default=False)
    only_employee_view = models.BooleanField(default=False)
    # Spelled as the client spells them.
    is_access_to_settings = models.BooleanField(default=False)
    is_access_to_leaveDetails = models.BooleanField(default=False)
    is_access_to_leaveCalendar = models.BooleanField(default=False)
    is_techinal_employee_view = models.BooleanField(default=False)

    def __str__(self):
        return self.name


class UserManager(BaseUserManager):
    def create_user(self, username, password=None, **extra):
        if not username:
            raise ValueError("username is required")
        user = self.model(username=username, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, username, password=None, **extra):
        extra.setdefault("is_admin", True)
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        return self.create_user(username, password, **extra)


class User(AbstractBaseUser, PermissionsMixin, TimeStamped):
    """Login identity. `/getuser` returns this plus its employee record."""

    username = models.CharField(max_length=150, unique=True)
    email = models.EmailField(max_length=254, blank=True, default="")
    type = models.CharField(max_length=40, blank=True, default="employee")

    is_admin = models.BooleanField(default=False)
    is_login = models.BooleanField(default=False)
    # Set when a password reset is pending; the client routes on it.
    is_forgot = models.BooleanField(default=False)
    # False until the new-joiner form at /form is completed.
    is_submit = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    reset_token = models.CharField(max_length=255, blank=True, default="")
    reset_token_expires_at = models.DateTimeField(null=True, blank=True)

    objects = UserManager()

    USERNAME_FIELD = "username"
    REQUIRED_FIELDS = []

    def __str__(self):
        return self.username


class Employee(TimeStamped):
    GENDER_CHOICES = [("male", "Male"), ("female", "Female"), ("other", "Other")]
    # The form's own list; `employment_type` is one of these slugs.
    EMPLOYMENT_CHOICES = [
        ("permanent", "Permanent"),
        ("apprenticeship", "Apprenticeship"),
        ("intern", "Intern"),
        ("trainee", "Trainee"),
    ]

    user = models.OneToOneField(User, null=True, blank=True, on_delete=models.SET_NULL,
                                related_name="employee")
    company = models.ForeignKey(Company, null=True, blank=True, on_delete=models.SET_NULL,
                                related_name="employees")
    department = models.ForeignKey(Department, null=True, blank=True, on_delete=models.SET_NULL,
                                   related_name="employees")
    role = models.ForeignKey(Role, null=True, blank=True, on_delete=models.SET_NULL,
                             related_name="employees")

    employee_code = models.CharField(max_length=40, blank=True, default="")
    first_name = models.CharField(max_length=80, blank=True, default="")
    middle_name = models.CharField(max_length=80, blank=True, default="")
    last_name = models.CharField(max_length=80, blank=True, default="")
    display_name = models.CharField(max_length=160, blank=True, default="")

    email = models.EmailField(max_length=254, blank=True, default="")
    personal_email = models.EmailField(max_length=254, blank=True, default="")
    contact_number = models.CharField(max_length=32, blank=True, default="")
    emergency_contact_number = models.CharField(max_length=32, blank=True, default="")

    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, blank=True, default="")
    date_of_birth = models.DateField(null=True, blank=True)
    image = models.ImageField(upload_to="employees/", null=True, blank=True)

    employment_type = models.CharField(max_length=20, choices=EMPLOYMENT_CHOICES,
                                       blank=True, default="permanent")
    date_of_joining = models.DateField(null=True, blank=True)
    completion_date = models.DateField(null=True, blank=True)
    salary_start_date = models.DateField(null=True, blank=True)

    in_probation = models.BooleanField(default=False)
    probation_start_date = models.DateField(null=True, blank=True)
    probation_end_date = models.DateField(null=True, blank=True)

    notice_period_start_date = models.DateField(null=True, blank=True)
    notice_period_end_date = models.DateField(null=True, blank=True)
    company_left_date = models.DateField(null=True, blank=True)

    office_skype = models.CharField(max_length=120, blank=True, default="")
    personal_skype = models.CharField(max_length=120, blank=True, default="")
    slack_id = models.CharField(max_length=60, blank=True, default="")
    slack_personal_id = models.CharField(max_length=60, blank=True, default="")
    # Id in the BioTime/EasyTime punch device, used to match attendance rows.
    easy_time_id = models.CharField(max_length=60, blank=True, default="")
    locker_number = models.CharField(max_length=40, blank=True, default="")

    # Excluded from the sandwich-leave rule (leave either side of a holiday).
    is_sandwich_blacklisted = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    # The Technology tab stores these as comma-joined "name-proficiency"
    # pairs, e.g. "React-80,Django-60".
    technologies = models.TextField(blank=True, default="")
    primary_technology = models.TextField(blank=True, default="")
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["first_name", "last_name"]
        indexes = [
            models.Index(fields=["is_active", "is_deleted"]),
            models.Index(fields=["easy_time_id"]),
        ]

    def __str__(self):
        return self.full_name or f"employee#{self.pk}"

    @property
    def full_name(self):
        return " ".join(p for p in (self.first_name, self.last_name) if p)

    @property
    def tenure_days(self):
        if not self.date_of_joining:
            return None
        from django.utils import timezone

        end = self.company_left_date or timezone.localdate()
        return (end - self.date_of_joining).days
