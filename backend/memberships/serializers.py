from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from members.models import MemberProfile

from .models import DURATION_DAYS_MAP, MembershipPlan, MemberSubscription


class MembershipPlanSerializer(serializers.ModelSerializer):
    duration_days = serializers.IntegerField(required=False, min_value=1)

    class Meta:
        model = MembershipPlan
        fields = (
            "id",
            "name",
            "duration_type",
            "duration_days",
            "price",
            "description",
            "features",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def validate(self, attrs):
        if not self.instance and not attrs.get("duration_days"):
            duration_type = attrs.get("duration_type", MembershipPlan.DurationType.MONTHLY)
            attrs["duration_days"] = DURATION_DAYS_MAP.get(duration_type, 30)
        return attrs


class MemberSubscriptionSerializer(serializers.ModelSerializer):
    member_name = serializers.CharField(source="member.user.full_name", read_only=True)
    member_code = serializers.CharField(source="member.member_code", read_only=True)
    member_email = serializers.EmailField(source="member.user.email", read_only=True)
    plan_name = serializers.CharField(source="plan.name", read_only=True)
    plan_price = serializers.DecimalField(
        source="plan.price", max_digits=10, decimal_places=2, read_only=True
    )
    plan_duration_type = serializers.CharField(source="plan.duration_type", read_only=True)
    effective_status = serializers.ReadOnlyField()
    days_remaining = serializers.ReadOnlyField()

    class Meta:
        model = MemberSubscription
        fields = (
            "id",
            "member",
            "member_name",
            "member_code",
            "member_email",
            "plan",
            "plan_name",
            "plan_price",
            "plan_duration_type",
            "start_date",
            "end_date",
            "status",
            "effective_status",
            "days_remaining",
            "notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "member_name",
            "member_code",
            "member_email",
            "plan_name",
            "plan_price",
            "plan_duration_type",
            "effective_status",
            "days_remaining",
            "created_at",
            "updated_at",
        )
        extra_kwargs = {
            "end_date": {"required": False},
            "start_date": {"required": False},
        }

    def validate(self, attrs):
        plan = attrs.get("plan") or (self.instance.plan if self.instance else None)
        start_date = attrs.get("start_date") or (
            self.instance.start_date if self.instance else timezone.localdate()
        )
        end_date = attrs.get("end_date")
        if not end_date and plan:
            end_date = start_date + timedelta(days=plan.duration_days)
            attrs["end_date"] = end_date
        if not self.instance:
            attrs["start_date"] = start_date
        if end_date and start_date and end_date <= start_date:
            raise serializers.ValidationError({"end_date": "End date must be after start date."})
        return attrs


class SubscriptionRenewSerializer(serializers.Serializer):
    plan = serializers.PrimaryKeyRelatedField(
        queryset=MembershipPlan.objects.filter(is_active=True),
        required=False,
        allow_null=True,
    )
    status = serializers.ChoiceField(
        choices=MemberSubscription.Status.choices,
        required=False,
        default=MemberSubscription.Status.ACTIVE,
    )
    notes = serializers.CharField(required=False, allow_blank=True, default="")
