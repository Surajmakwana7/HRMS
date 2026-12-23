from rest_framework import serializers

from accounts.serializers import EmployeeBriefSerializer

from .models import (
    TYPE_LEAVE,
    ExcelLeaveDiscrepancy,
    ExcelLeaveRow,
    ExcelLeaveUpload,
    Holiday,
    Leave,
    LeaveBalance,
    LeaveMonthBalance,
    LeaveDate,
)


class LeaveDateSerializer(serializers.ModelSerializer):
    leave_id = serializers.IntegerField(source="leave.id", read_only=True)

    class Meta:
        model = LeaveDate
        fields = ["id", "leave_id", "date", "requested_leave_type", "approved_leave_type"]


class LeaveSerializer(serializers.ModelSerializer):
    # `leavedates` is the exact key the edit dialog reads.
    leavedates = LeaveDateSerializer(many=True, read_only=True)
    employee = EmployeeBriefSerializer(read_only=True)
    employee_id = serializers.IntegerField(write_only=False, required=False)
    employee_name = serializers.SerializerMethodField()
    total_days = serializers.FloatField(read_only=True)
    # The leave table reads these three names directly.
    leaveCount = serializers.SerializerMethodField()
    action_by = serializers.SerializerMethodField()
    # The request-details dialog shows one pair or the other depending on
    # whether the row is leave or an extra day.
    total_FullDay_Leaves = serializers.SerializerMethodField()
    total_HalfDay_Leaves = serializers.SerializerMethodField()
    total_Extra_FullDay = serializers.SerializerMethodField()
    total_Extra_HalfDay = serializers.SerializerMethodField()

    class Meta:
        model = Leave
        fields = [
            "id", "employee", "employee_id", "employee_name", "leave_date", "to_date",
            "reason", "reason_type", "type", "description", "leave_status",
            "is_sandwich", "acknowledged_at", "leavedates", "total_days",
            "leaveCount", "action_by", "total_FullDay_Leaves",
            "total_HalfDay_Leaves", "total_Extra_FullDay", "total_Extra_HalfDay",
            "createdAt", "updatedAt",
        ]

    def get_employee_name(self, obj):
        employee = obj.employee
        return employee.display_name or employee.full_name

    def get_leaveCount(self, obj):
        """Days this request accounts for.

        Sent rather than left null: the table only falls back to computing it
        client-side when the key is exactly `null`, and its own half-day
        handling disagrees with the server's.
        """
        return obj.total_days

    def get_action_by(self, obj):
        actor = obj.actioned_by
        if actor is None:
            return None
        return actor.display_name or actor.full_name

    def _is_leave(self, obj):
        return obj.type == TYPE_LEAVE

    def get_total_FullDay_Leaves(self, obj):
        return obj.full_day_count if self._is_leave(obj) else 0

    def get_total_HalfDay_Leaves(self, obj):
        return obj.half_day_count if self._is_leave(obj) else 0

    def get_total_Extra_FullDay(self, obj):
        return 0 if self._is_leave(obj) else obj.full_day_count

    def get_total_Extra_HalfDay(self, obj):
        return 0 if self._is_leave(obj) else obj.half_day_count


class LeaveBalanceSerializer(serializers.ModelSerializer):
    employee = EmployeeBriefSerializer(read_only=True)
    employee_id = serializers.IntegerField(required=False)
    employee_name = serializers.SerializerMethodField()
    remaining = serializers.FloatField(read_only=True)

    class Meta:
        model = LeaveBalance
        fields = ["id", "employee", "employee_id", "employee_name", "year",
                  "allotted", "used", "carried_forward", "remaining",
                  "createdAt", "updatedAt"]

    def get_employee_name(self, obj):
        return obj.employee.display_name or obj.employee.full_name


class HolidaySerializer(serializers.ModelSerializer):
    # The holidays screen and the calendar call the name `description`.
    description = serializers.CharField(source="name", read_only=True)
    company_id = serializers.IntegerField(required=False, allow_null=True)

    class Meta:
        model = Holiday
        fields = ["id", "name", "description", "date", "company_id", "is_active", "createdAt", "updatedAt"]


class ExcelLeaveUploadSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = ExcelLeaveUpload
        fields = ["id", "original_name", "file_url", "year", "row_count",
                  "discrepancy_count", "createdAt"]

    def get_file_url(self, obj):
        return obj.file.url if obj.file else None


class ExcelLeaveRowSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExcelLeaveRow
        fields = ["id", "upload_id", "employee_id", "employee_code", "employee_name",
                  "year", "allotted", "used", "createdAt"]


class ExcelLeaveDiscrepancySerializer(serializers.ModelSerializer):
    employee_name = serializers.SerializerMethodField()

    class Meta:
        model = ExcelLeaveDiscrepancy
        fields = ["id", "upload_id", "employee_id", "employee_name", "field",
                  "sheet_value", "system_value", "note", "resolved", "resolved_at",
                  "createdAt"]

    def get_employee_name(self, obj):
        if obj.employee is None:
            return ""
        return obj.employee.display_name or obj.employee.full_name


class LeaveMonthBalanceSerializer(serializers.ModelSerializer):
    """One month of the Balance screen's ledger.

    The numbers go out as plain floats: the screen sums them
    (`acc + m.leave_taken`), so a decimal string would concatenate.
    """

    prev_leave_balance = serializers.FloatField()
    paid_leave = serializers.FloatField()
    leave_taken = serializers.FloatField()
    extra_days = serializers.FloatField()
    paid_days = serializers.FloatField()
    leave_balance = serializers.FloatField()

    class Meta:
        model = LeaveMonthBalance
        fields = ["id", "employee_id", "year", "month", "prev_leave_balance",
                  "paid_leave", "leave_taken", "extra_days", "paid_days",
                  "leave_balance", "comment", "all_report_submit"]
