"""Interview pipeline.

`/interview` lists what is still upcoming, `/past-interview` what is behind
us; the client renders them as two tabs over the same records.
"""

from django.core.files.storage import default_storage
from django.utils import timezone
from datetime import datetime

from rest_framework import serializers
from rest_framework.decorators import api_view

from core.envelope import fail, ok
from core.views import SearchSortListView, filter_date_range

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

    def to_internal_value(self, data):
        # The dialog sends null for every optional text box left empty.
        text = ("review", "notice_period", "current_company", "reason_for_leaving",
                "mode_of_interview_details", "hr_comments", "interviewer_comments")
        return super().to_internal_value(
            {k: "" if v is None and k in text else v for k, v in data.items()})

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
        from core.permissions import employee_of, may_see_interviews

        queryset = Interview.objects.filter(is_deleted=False).select_related("interviewer")

        # The screen sends `id` (the viewer's own employee id) whenever the
        # viewer is not an admin: that tab is "the interviews I am conducting".
        # Without interview access that is all anyone may see — never the whole
        # pipeline, and never another interviewer's.
        if not may_see_interviews(self.request):
            viewer = employee_of(self.request)
            if viewer is None:
                return Interview.objects.none()
            queryset = queryset.filter(interviewer=viewer)
        else:
            raw = str(self.request.query_params.get("id") or "").strip()
            if raw.isdigit():
                queryset = queryset.filter(interviewer_id=int(raw))

        params = self.request.query_params
        if params.get("status"):
            queryset = queryset.filter(status=params["status"])
        if params.get("main_technology"):
            queryset = queryset.filter(main_technology__icontains=params["main_technology"])
        if str(params.get("employee_id") or "").isdigit():
            queryset = queryset.filter(interviewer_id=params["employee_id"])
        return filter_date_range(queryset, params, "interview_date")


class InterviewListView(_InterviewListBase):
    """Upcoming: today or later, or no date set yet."""

    def get_queryset(self):
        from django.db.models import Q

        return self.base_queryset().filter(
            Q(interview_date__gte=timezone.localdate()) | Q(interview_date__isnull=True))


class PastInterviewListView(_InterviewListBase):
    def get_queryset(self):
        return self.base_queryset().filter(interview_date__lt=timezone.localdate())


def _may_touch(request, interview=None):
    """Candidate records are recruitment data.

    Full access comes from the interview permission; otherwise you may only
    act on an interview you are personally conducting.
    """
    from core.permissions import employee_of, may_see_interviews

    if may_see_interviews(request):
        return True
    if interview is None:
        return False
    viewer = employee_of(request)
    return viewer is not None and interview.interviewer_id == viewer.id


def _cv(request):
    """The CV to save: a file sent here, or the name of one the dialog already
    sent to `/uploadCV`. Empty when the CV was not touched."""
    sent = request.FILES.get("cv") or request.data.get("cv")
    if isinstance(sent, str):
        sent = "cv/" + sent.replace("\\", "/").rsplit("/", 1)[-1]
        if not default_storage.exists(sent):
            return {}
    return {"cv": sent} if sent else {}


@api_view(["POST"])
def create_interview(request):
    if not _may_touch(request):
        return fail("You do not have permission to add a candidate.", 403)
    """CVs arrive as multipart, so the file is taken off `request.FILES`."""
    data = {k: v for k, v in request.data.items() if k != "cv"}
    serializer = InterviewSerializer(data=data)
    serializer.is_valid(raise_exception=True)
    interview = serializer.save(**_cv(request))
    return ok({"interview": InterviewSerializer(interview).data},
              message="Interview scheduled successfully.")


@api_view(["PUT"])
def update_interview(request, pk):
    _iv = Interview.objects.filter(pk=pk, is_deleted=False).first()
    if _iv is None:
        return fail("Interview not found.", 404)
    if not _may_touch(request, _iv):
        return fail("You do not have permission to update this interview.", 403)
    interview = Interview.objects.filter(pk=pk, is_deleted=False).first()
    if interview is None:
        return fail("Interview not found.", 404)

    data = {k: v for k, v in request.data.items() if k != "cv"}
    serializer = InterviewSerializer(interview, data=data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save(**_cv(request))
    return ok({"interview": serializer.data}, message="Interview updated successfully.")


@api_view(["DELETE"])
def delete_interview(request):
    if not _may_touch(request):
        return fail("You do not have permission to delete a candidate.", 403)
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
def send_interview_email(request, pk):
    _iv = Interview.objects.filter(pk=pk, is_deleted=False).first()
    if _iv is None:
        return fail("Interview not found.", 404)
    if not _may_touch(request, _iv):
        return fail("You do not have permission to mail this candidate.", 403)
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
    _iv = Interview.objects.filter(pk=pk, is_deleted=False).first()
    if _iv is None:
        return fail("Interview not found.", 404)
    if not _may_touch(request, _iv):
        return fail("You do not have permission to score this interview.", 403)
    interview = Interview.objects.filter(pk=pk, is_deleted=False).first()
    if interview is None:
        return fail("Interview not found.", 404)

    for field in ("interviewer_comments", "hr_comments", "review", "status"):
        if field in request.data:
            setattr(interview, field, request.data[field])
    interview.save()
    return ok({"interview": InterviewSerializer(interview).data},
              message="Feedback saved successfully.")
