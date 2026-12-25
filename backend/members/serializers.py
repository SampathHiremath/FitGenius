from decimal import Decimal

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers

from accounts.models import User
from accounts.serializers import UserSerializer
from trainers.models import TrainerProfile
from trainers.serializers import TrainerPublicSerializer

from .models import MemberProfile


class MemberProfileSerializer(serializers.ModelSerializer):
    """Read serializer exposing member fitness profile, user info, and assigned trainer."""

    user = UserSerializer(read_only=True)
    assigned_trainer_detail = TrainerPublicSerializer(
        source="assigned_trainer", read_only=True
    )
    bmi = serializers.ReadOnlyField()

    class Meta:
        model = MemberProfile
        fields = (
            "id",
            "member_code",
            "user",
            "fitness_goal",
            "experience_level",
            "height_cm",
            "current_weight_kg",
            "target_weight_kg",
            "bmi",
            "medical_notes",
            "emergency_contact_name",
            "emergency_contact_phone",
            "assigned_trainer",
            "assigned_trainer_detail",
            "trainer_notes",
            "joined_date",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class MemberCreateSerializer(serializers.Serializer):
    """Admin serializer to create a Member User + MemberProfile atomically."""

    email = serializers.EmailField()
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True, default="")
    password = serializers.CharField(write_only=True)
    date_of_birth = serializers.DateField(required=False, allow_null=True)
    gender = serializers.ChoiceField(
        choices=User.Gender.choices, required=False, allow_blank=True, default=""
    )

    fitness_goal = serializers.ChoiceField(
        choices=MemberProfile.FitnessGoal.choices,
        required=False,
        default=MemberProfile.FitnessGoal.GENERAL_FITNESS,
    )
    experience_level = serializers.ChoiceField(
        choices=MemberProfile.ExperienceLevel.choices,
        required=False,
        default=MemberProfile.ExperienceLevel.BEGINNER,
    )
    height_cm = serializers.DecimalField(
        max_digits=5, decimal_places=2, required=False, allow_null=True, min_value=Decimal("50")
    )
    current_weight_kg = serializers.DecimalField(
        max_digits=5, decimal_places=2, required=False, allow_null=True, min_value=Decimal("20")
    )
    target_weight_kg = serializers.DecimalField(
        max_digits=5, decimal_places=2, required=False, allow_null=True, min_value=Decimal("20")
    )
    medical_notes = serializers.CharField(required=False, allow_blank=True, default="")
    emergency_contact_name = serializers.CharField(max_length=120, required=False, allow_blank=True, default="")
    emergency_contact_phone = serializers.CharField(max_length=20, required=False, allow_blank=True, default="")
    assigned_trainer_id = serializers.IntegerField(required=False, allow_null=True)

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def validate_assigned_trainer_id(self, value):
        if value is not None and not TrainerProfile.objects.filter(pk=value).exists():
            raise serializers.ValidationError("Selected trainer does not exist.")
        return value

    @transaction.atomic
    def create(self, validated_data):
        trainer_id = validated_data.pop("assigned_trainer_id", None)
        user = User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data["first_name"],
            last_name=validated_data["last_name"],
            phone=validated_data.get("phone", ""),
            date_of_birth=validated_data.get("date_of_birth"),
            gender=validated_data.get("gender", ""),
            role=User.Role.MEMBER,
        )
        profile, _ = MemberProfile.objects.get_or_create(user=user)
        for field in (
            "fitness_goal",
            "experience_level",
            "height_cm",
            "current_weight_kg",
            "target_weight_kg",
            "medical_notes",
            "emergency_contact_name",
            "emergency_contact_phone",
        ):
            if field in validated_data:
                setattr(profile, field, validated_data[field])
        if trainer_id is not None:
            profile.assigned_trainer_id = trainer_id
        profile.save()
        return profile


class MemberAdminUpdateSerializer(serializers.Serializer):
    """Admin serializer to update Member user info, fitness profile, and assignment."""

    first_name = serializers.CharField(max_length=100, required=False)
    last_name = serializers.CharField(max_length=100, required=False)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    is_active = serializers.BooleanField(required=False)

    fitness_goal = serializers.ChoiceField(choices=MemberProfile.FitnessGoal.choices, required=False)
    experience_level = serializers.ChoiceField(choices=MemberProfile.ExperienceLevel.choices, required=False)
    height_cm = serializers.DecimalField(
        max_digits=5, decimal_places=2, required=False, allow_null=True, min_value=Decimal("50")
    )
    current_weight_kg = serializers.DecimalField(
        max_digits=5, decimal_places=2, required=False, allow_null=True, min_value=Decimal("20")
    )
    target_weight_kg = serializers.DecimalField(
        max_digits=5, decimal_places=2, required=False, allow_null=True, min_value=Decimal("20")
    )
    medical_notes = serializers.CharField(required=False, allow_blank=True)
    emergency_contact_name = serializers.CharField(max_length=120, required=False, allow_blank=True)
    emergency_contact_phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    trainer_notes = serializers.CharField(required=False, allow_blank=True)
    assigned_trainer_id = serializers.IntegerField(required=False, allow_null=True)

    def validate_assigned_trainer_id(self, value):
        if value is not None and not TrainerProfile.objects.filter(pk=value).exists():
            raise serializers.ValidationError("Selected trainer does not exist.")
        return value

    @transaction.atomic
    def update(self, instance, validated_data):
        user = instance.user
        for field in ("first_name", "last_name", "phone", "is_active"):
            if field in validated_data:
                setattr(user, field, validated_data[field])
        user.save()

        if "assigned_trainer_id" in validated_data:
            instance.assigned_trainer_id = validated_data.pop("assigned_trainer_id")

        for field in (
            "fitness_goal",
            "experience_level",
            "height_cm",
            "current_weight_kg",
            "target_weight_kg",
            "medical_notes",
            "emergency_contact_name",
            "emergency_contact_phone",
            "trainer_notes",
        ):
            if field in validated_data:
                setattr(instance, field, validated_data[field])
        instance.save()
        return instance


class MemberSelfUpdateSerializer(serializers.ModelSerializer):
    """Fields a Gym Member is permitted to update on their own fitness profile."""

    class Meta:
        model = MemberProfile
        fields = (
            "fitness_goal",
            "experience_level",
            "height_cm",
            "current_weight_kg",
            "target_weight_kg",
            "medical_notes",
            "emergency_contact_name",
            "emergency_contact_phone",
        )


class MemberTrainerNotesSerializer(serializers.ModelSerializer):
    """Trainers may only update feedback notes on their assigned members."""

    class Meta:
        model = MemberProfile
        fields = ("trainer_notes",)


class AssignTrainerSerializer(serializers.Serializer):
    """Payload to assign or unassign (`trainer_id: null`) a trainer for a member."""

    trainer_id = serializers.IntegerField(allow_null=True)

    def validate_trainer_id(self, value):
        if value is not None and not TrainerProfile.objects.filter(pk=value).exists():
            raise serializers.ValidationError("Selected trainer does not exist.")
        return value
