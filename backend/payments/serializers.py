from rest_framework import serializers

from memberships.models import MemberSubscription

from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    member_name = serializers.CharField(source="member.user.full_name", read_only=True)
    member_code = serializers.CharField(source="member.member_code", read_only=True)
    plan_name = serializers.SerializerMethodField()
    recorded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = (
            "id",
            "receipt_number",
            "member",
            "member_name",
            "member_code",
            "subscription",
            "plan_name",
            "amount",
            "payment_method",
            "status",
            "payment_date",
            "reference_number",
            "notes",
            "recorded_by",
            "recorded_by_name",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "receipt_number",
            "member_name",
            "member_code",
            "plan_name",
            "recorded_by",
            "recorded_by_name",
            "created_at",
            "updated_at",
        )

    def get_plan_name(self, obj):
        return obj.subscription.plan.name if obj.subscription else None

    def get_recorded_by_name(self, obj):
        return obj.recorded_by.full_name if obj.recorded_by else None

    def validate(self, attrs):
        member = attrs.get("member") or (self.instance.member if self.instance else None)
        subscription = attrs.get("subscription") if "subscription" in attrs else (
            self.instance.subscription if self.instance else None
        )
        if subscription and member and subscription.member_id != member.id:
            raise serializers.ValidationError(
                {"subscription": "Selected subscription does not belong to this member."}
            )
        return attrs
