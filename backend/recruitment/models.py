"""Interview pipeline."""

from django.db import models

from accounts.models import Employee, TimeStamped


class Interview(TimeStamped):
    # The dialog stores the label it shows, so these are the values verbatim.
    STATUS_CHOICES = [(v, v) for v in (
        "Shortlisted", "Interview", "Rejected", "Contact in Future",
        "Offered", "Joined", "Cancelled",
    )]
    MODE_CHOICES = [("online", "online"), ("offline", "offline")]

    name = models.CharField(max_length=160)
    email = models.EmailField(max_length=254, blank=True, default="")
    contact_number = models.CharField(max_length=32, blank=True, default="")

    main_technology = models.CharField(max_length=120, blank=True, default="")
    experience = models.CharField(max_length=60, blank=True, default="")
    current_company = models.CharField(max_length=160, blank=True, default="")
    current_ctc = models.CharField(max_length=60, blank=True, default="")
    last_ctc_revision_date = models.DateField(null=True, blank=True)
    expected_ctc = models.CharField(max_length=60, blank=True, default="")
    notice_period = models.CharField(max_length=60, blank=True, default="")
    expected_date_of_joining = models.DateField(null=True, blank=True)
    reason_for_leaving = models.TextField(blank=True, default="")

    interview_date = models.DateField(null=True, blank=True)
    interview_time = models.TimeField(null=True, blank=True)
    mode_of_interview = models.CharField(max_length=20, choices=MODE_CHOICES, blank=True,
                                         default="")
    # Meeting link or office address, depending on the mode.
    mode_of_interview_details = models.CharField(max_length=500, blank=True, default="")

    interviewer = models.ForeignKey(Employee, null=True, blank=True, on_delete=models.SET_NULL,
                                    related_name="interviews")
    interviewer_comments = models.TextField(blank=True, default="")
    hr_comments = models.TextField(blank=True, default="")
    review = models.TextField(blank=True, default="")

    status = models.CharField(max_length=40, choices=STATUS_CHOICES,
                              default="Shortlisted")
    cv = models.FileField(upload_to="cv/", null=True, blank=True)

    # Set once the invitation mail goes out, so "resend" is distinguishable.
    email_sent_at = models.DateTimeField(null=True, blank=True)
    is_deleted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-interview_date", "-createdAt"]
        indexes = [models.Index(fields=["status", "interview_date"])]

    def __str__(self):
        return self.name
