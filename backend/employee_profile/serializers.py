from rest_framework import serializers

from .models import (
    Address,
    BankDetail,
    Document,
    Education,
    EmployeeTechnology,
    Nominee,
    Technology,
    WorkHistory,
)


class _Base(serializers.ModelSerializer):
    """Exposes `employee_id` as a plain integer, which is what the client
    sends and reads."""

    employee_id = serializers.IntegerField()


class AddressSerializer(_Base):
    # The address table's column id is `Address_type`, with a capital A.
    Address_type = serializers.CharField(source="address_type", required=False)

    class Meta:
        model = Address
        exclude = ["employee"]


class BankDetailSerializer(_Base):
    class Meta:
        model = BankDetail
        exclude = ["employee"]


class EducationSerializer(_Base):
    class Meta:
        model = Education
        exclude = ["employee"]


class WorkHistorySerializer(_Base):
    class Meta:
        model = WorkHistory
        exclude = ["employee"]


class NomineeSerializer(_Base):
    class Meta:
        model = Nominee
        exclude = ["employee"]


class DocumentSerializer(_Base):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = Document
        exclude = ["employee"]

    def get_file_url(self, obj):
        return obj.file.url if obj.file else None


class TechnologySerializer(serializers.ModelSerializer):
    class Meta:
        model = Technology
        fields = "__all__"


class EmployeeTechnologySerializer(serializers.ModelSerializer):
    employee_id = serializers.IntegerField()
    technology_id = serializers.IntegerField()
    name = serializers.CharField(source="technology.name", read_only=True)

    class Meta:
        model = EmployeeTechnology
        fields = ["id", "employee_id", "technology_id", "name", "is_primary",
                  "createdAt", "updatedAt"]
