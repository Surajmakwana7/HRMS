from rest_framework import serializers

from accounts.serializers import EmployeeBriefSerializer

from .models import SalarySlip


class SalarySlipSerializer(serializers.ModelSerializer):
    employee = EmployeeBriefSerializer(read_only=True)
    published_by = EmployeeBriefSerializer(read_only=True)
    period_label = serializers.CharField(read_only=True)
    download_url = serializers.SerializerMethodField()
    is_mine = serializers.SerializerMethodField()
    acknowledged = serializers.SerializerMethodField()

    class Meta:
        model = SalarySlip
        fields = ["id", "employee", "employee_id", "year", "month",
                  "period_label", "original_name", "content_type", "size",
                  "gross_pay", "deductions", "net_pay", "note",
                  "published_by", "published_at", "acknowledged_at",
                  "acknowledged", "download_url", "is_mine",
                  "createdAt", "updatedAt"]

    def get_download_url(self, obj):
        # An API path, not a file path: the bytes sit outside MEDIA_ROOT and
        # there is no URL that reaches them without an auth check.
        return f"/api/salary-slip-download/{obj.id}"

    def get_is_mine(self, obj):
        viewer = self.context.get("viewer")
        return bool(viewer and obj.employee_id == viewer.id)

    def get_acknowledged(self, obj):
        return obj.acknowledged_at is not None
