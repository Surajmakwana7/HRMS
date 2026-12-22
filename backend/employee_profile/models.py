"""The per-employee profile tabs: address, bank, education, work history,
nominee, documents and technologies.

Each is a separate list under one employee, matching the tabs in
`pages/Emplyoee/EmplyoeeDetails`.
"""

from django.db import models

from accounts.models import Employee, TimeStamped


class Address(TimeStamped):
    # The add dialog's radio values; "present" is the client's word for the
    # address someone currently lives at.
    ADDRESS_TYPE_CHOICES = [("present", "Present"), ("permanent", "Permanent")]

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="addresses")
    address = models.TextField(blank=True, default="")
    address_type = models.CharField(max_length=20, choices=ADDRESS_TYPE_CHOICES,
                                    default="present")
    city = models.CharField(max_length=120, blank=True, default="")
    district = models.CharField(max_length=120, blank=True, default="")
    state = models.CharField(max_length=120, blank=True, default="")
    country = models.CharField(max_length=120, blank=True, default="")
    pincode = models.CharField(max_length=20, blank=True, default="")
    google_map_link = models.CharField(max_length=500, blank=True, default="")
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-createdAt"]


class BankDetail(TimeStamped):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="bank_details")
    bank_name = models.CharField(max_length=160, blank=True, default="")
    beneficiary_name = models.CharField(max_length=160, blank=True, default="")
    account_no = models.CharField(max_length=60, blank=True, default="")
    ifsc_code = models.CharField(max_length=30, blank=True, default="")
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-createdAt"]


class Education(TimeStamped):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="educations")
    degree = models.CharField(max_length=160, blank=True, default="")
    institution = models.CharField(max_length=200, blank=True, default="")
    start_year = models.CharField(max_length=10, blank=True, default="")
    end_year = models.CharField(max_length=10, blank=True, default="")
    achievements = models.TextField(blank=True, default="")
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-end_year"]


class WorkHistory(TimeStamped):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="work_history")
    company_name = models.CharField(max_length=200, blank=True, default="")
    job_title = models.CharField(max_length=160, blank=True, default="")
    from_date = models.DateField(null=True, blank=True)
    to_date = models.DateField(null=True, blank=True)
    achievements = models.TextField(blank=True, default="")
    # The work form sets this from the submitter's own access level.
    add_by_admin = models.BooleanField(default=False)
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-from_date"]
        verbose_name_plural = "work history"


class Nominee(TimeStamped):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="nominees")
    name = models.CharField(max_length=160, blank=True, default="")
    relation = models.CharField(max_length=80, blank=True, default="")
    date = models.DateField(null=True, blank=True)
    marital_status = models.CharField(max_length=40, blank=True, default="")
    mobile_number = models.CharField(max_length=32, blank=True, default="")
    aadhar_card_number = models.CharField(max_length=40, blank=True, default="")
    present_address = models.TextField(blank=True, default="")
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-createdAt"]


class Document(TimeStamped):
    """Scanned identity and certificate files.

    `document_type` carries the values the upload screen offers: aadhar_card,
    pan_card, driving_licence_card, latest_graduation_certificate, other.
    """

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="documents")
    document_type = models.CharField(max_length=60, blank=True, default="other")
    file = models.FileField(upload_to="documents/", null=True, blank=True)
    original_name = models.CharField(max_length=255, blank=True, default="")
    esic_number = models.CharField(max_length=60, blank=True, default="")
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-createdAt"]


class Technology(TimeStamped):
    name = models.CharField(max_length=120, unique=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "technologies"

    def __str__(self):
        return self.name


class EmployeeTechnology(TimeStamped):
    """An employee's skills, with one flagged as primary."""

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE,
                                 related_name="technology_links")
    technology = models.ForeignKey(Technology, on_delete=models.CASCADE,
                                   related_name="employees")
    is_primary = models.BooleanField(default=False)

    class Meta:
        ordering = ["-is_primary", "technology__name"]
        unique_together = [("employee", "technology")]
