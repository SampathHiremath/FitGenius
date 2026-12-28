from rest_framework import serializers

from .models import Attendance


class AttendanceSerializer(serializers.ModelSerializer):
    member_name = serializers.CharField(source="member.user.full_name", read_only=True)
    member_code = serializers.CharField(source="member.member_code", read_only=True)
    duration_minutes = serializers.ReadOnlyField()
    is_active_session = serializers.ReadOnlyField()

    class Meta:
        model = Attendance
        fields = (
            "id",
            "member",
            "member_name",
            "member_code",
            "date",
            "check_in_time",
            "check_out_time",
            "duration_minutes",
            "is_active_session",
            "notes",
            "recorded_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields
