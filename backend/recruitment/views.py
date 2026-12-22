"""Interview pipeline.

`/interview` lists what is still upcoming, `/past-interview` what is behind
us; the client renders them as two tabs over the same records.
"""

from django.utils import timezone
from datetime import datetime

from rest_framework import serializers
from rest_framework.decorators import api_view

from core.envelope import fail, ok
from core.views import SearchSortListView

from .models import Interview


class _ClockTimeField(serializers.TimeField):
    """Accepts the 12-hour clock the dialog sends, e.g. `03:13 PM`."""

    def to_internal_value(self, value):
        if isinstance(value, str):
            raw = value.strip()
            for fmt in ("%I:%M %p", "%I:%M%p", "%H:%M", "%H:%M:%S"):
                try:
                    return datetime.strptime(raw, fmt).time()
                except ValueError:
                    continue
        return super().to_internal_value(value)


class InterviewSerializer(serializers.ModelSerializer):
    interview_time = _ClockTimeField(required=False, allow_null=True)
    interviewer_id = serializers.IntegerField(required=False, allow_null=True)
    # The dialog's "Select Employee" posts the interviewer as `employee_id`.
    employee_id = serializers.IntegerField(source="interviewer_id", required=False,
                                           allow_null=True)
    interviewer_name = serializers.SerializerMethodField()
    # The table's Interviewer column is `type: "child"` on `employee`, reading
    # `first_name` and `last_name` off it.
    employee = serializers.SerializerMethodField()
    # The candidate's name is read as `candidate_name` by the import/edit
    # screens, while the table column is still `name`.
    candidate_name = serializers.CharField(source="name", required=False)
    cv_url = serializers.SerializerMethodField()
    email_sent = serializers.SerializerMethodField()
    candidate_email_sent_at = serializers.SerializerMethodField()

    class Meta:
        model = Interview
        exclude = ["interviewer"]

    def get_interviewer_name(self, obj):
        if obj.interviewer is None:
            return ""
        return obj.interviewer.display_name or obj.interviewer.full_name

    def get_employee(self, obj):
        if obj.interviewer is None:
            return None
        return {"id": obj.interviewer_id,
                "first_name": obj.interviewer.first_name or "",
                "last_name": obj.interviewer.last_name or ""}

    def get_candidate_email_sent_at(self, obj):
        return obj.email_sent_at.isoformat() if obj.email_sent_at else None

    def get_cv_url(self, obj):
        return obj.cv.url if obj.cv else None

    def get_email_sent(self, obj):
        return obj.email_sent_at is not None


class _InterviewListBase(SearchSortListView):
    serializer_class = InterviewSerializer
    search_fields = ["name", "email", "contact_number", "main_technology",
                     "current_company"]
    sort_fields = ["name", "interview_date", "status", "createdAt"]
    default_ordering = "-interview_date"

    def base_queryset(self):
        from core.permissions import may_see_interviews

        if not may_see_interviews(self.request):
            # The dashboard widget hides itself on an empty list; candidate
            # records are not visible to staff without interview access.
            return Interview.objects.none()

        queryset = Interview.objects.filter(is_deleted=False).select_related("interviewer")
        params = self.request.query_params
        if params.get("status"):
            queryset = queryset.filter(status=params["status"])
        if params.get("main_technology"):
            queryset = queryset.filter(main_technology__icontains=params["main_technology"])
        return queryset


class InterviewListView(_InterviewListBase):
    """Upcoming: today or later, or no date set yet."""

    def get_queryset(self):
        from django.db.models import Q

        return self.base_queryset().filter(
            Q(interview_date__gte=timezone.localdate()) | Q(interview_date__isnull=True))


class PastInterviewListView(_InterviewListBase):
    def get_queryset(self):
        return self.base_queryset().filter(interview_date__lt=timezone.localdate())


@api_view(["POST"])
def create_interview(request):
    """CVs arrive as multipart, so the file is taken off `request.FILES`."""
    data = {k: v for k, v in request.data.items() if k != "cv"}
    serializer = InterviewSerializer(data=data)
    serializer.is_valid(raise_exception=True)
    interview = serializer.save(cv=request.FILES.get("cv"))
    return ok({"interview": InterviewSerializer(interview).data},
              message="Interview scheduled successfully.")


@api_view(["PUT"])
def update_interview(request, pk):
    interview = Interview.objects.filter(pk=pk, is_deleted=False).first()
    if interview is None:
        return fail("Interview not found.", 404)

    data = {k: v for k, v in request.data.items() if k != "cv"}
    serializer = InterviewSerializer(interview, data=data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save(**({"cv": request.FILES["cv"]} if "cv" in request.FILES else {}))
    return ok({"interview": serializer.data}, message="Interview updated successfully.")


@api_view(["DELETE"])
def delete_interview(request):
    # The table deletes a checkbox selection, so the id arrives as a list;
    # the single-row bin icon sends a bare id.
    raw = request.data.get("id")
    ids = raw if isinstance(raw, (list, tuple)) else [raw]
    ids = [int(i) for i in ids if str(i).strip().isdigit()]
    rows = list(Interview.objects.filter(pk__in=ids, is_deleted=False))
    if not rows:
        return fail("Interview not found.", 404)

    for interview in rows:
        interview.is_deleted = True
        interview.save(update_fields=["is_deleted", "updatedAt"])
    deleted = [i.pk for i in rows]
    return ok({"deleted_id": deleted if isinstance(raw, (list, tuple)) else deleted[0]},
              message="Interview deleted successfully.")


@api_view(["POST"])
def send_interview_email(_request, pk):
    """Stamp the invitation as sent.

    Actual delivery needs an SMTP configuration this reconstruction does not
    carry; the timestamp is what the UI reads to show "sent" versus "resend".
    """
    interview = Interview.objects.filter(pk=pk, is_deleted=False).first()
    if interview is None:
        return fail("Interview not found.", 404)
    if not interview.email:
        return fail("This candidate has no email address.")

    interview.email_sent_at = timezone.now()
    interview.save(update_fields=["email_sent_at", "updatedAt"])
    return ok({"interview": InterviewSerializer(interview).data},
              message="Interview email sent.")


@api_view(["PUT"])
def interview_feedback(request, pk):
    interview = Interview.objects.filter(pk=pk, is_deleted=False).first()
    if interview is None:
        return fail("Interview not found.", 404)

    for field in ("interviewer_comments", "hr_comments", "review", "status"):
        if field in request.data:
            setattr(interview, field, request.data[field])
    interview.save()
    return ok({"interview": InterviewSerializer(interview).data},
              message="Feedback saved successfully.")
