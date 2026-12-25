from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers

from accounts.models import User
from accounts.serializers import UserSerializer

from .models import TrainerProfile


class TrainerPublicSerializer(serializers.ModelSerializer):
    """Safe trainer info visible to assigned Gym Members."""

    full_name = serializers.CharField(source="user.full_name", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    phone = serializers.CharField(source="user.phone", read_only=True)
    bio = serializers.CharField(source="user.bio", read_only=True)
    profile_photo_url = serializers.SerializerMethodField()

    class Meta:
        model = TrainerProfile
        fields = (
            "id",
            "full_name",
            "email",
            "phone",
            "bio",
            "profile_photo_url",
            "specialization",
            "certification",
            "experience_years",
            "is_available",
        )

    def get_profile_photo_url(self, obj):
        if not obj.user.profile_photo:
            return None
        request = self.context.get("request")
        if request is not None:
            return request.build_absolute_uri(obj.user.profile_photo.url)
        return obj.user.profile_photo.url


class TrainerProfileSerializer(serializers.ModelSerializer):
    """Full trainer representation for Admins and the owning Trainer."""

    user = UserSerializer(read_only=True)
    assigned_members_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = TrainerProfile
        fields = (
            "id",
            "user",
            "specialization",
            "certification",
            "experience_years",
            "hourly_rate",
            "is_available",
            "assigned_members_count",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "user", "assigned_members_count", "created_at", "updated_at")


class TrainerCreateSerializer(serializers.Serializer):
    """Admin serializer to create a Trainer User + TrainerProfile atomically."""

    email = serializers.EmailField()
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True, default="")
    password = serializers.CharField(write_only=True)
    bio = serializers.CharField(required=False, allow_blank=True, default="")

    specialization = serializers.CharField(max_length=150, required=False, default="General Fitness")
    certification = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")
    experience_years = serializers.IntegerField(min_value=0, max_value=60, required=False, default=0)
    hourly_rate = serializers.DecimalField(
        max_digits=8, decimal_places=2, required=False, allow_null=True, min_value=0
    )
    is_available = serializers.BooleanField(required=False, default=True)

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

    @transaction.atomic
    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data["first_name"],
            last_name=validated_data["last_name"],
            phone=validated_data.get("phone", ""),
            bio=validated_data.get("bio", ""),
            role=User.Role.TRAINER,
        )
        # Signal may have already created the profile; update it cleanly.
        profile, _ = TrainerProfile.objects.get_or_create(user=user)
        profile.specialization = validated_data.get("specialization", "General Fitness")
        profile.certification = validated_data.get("certification", "")
        profile.experience_years = validated_data.get("experience_years", 0)
        profile.hourly_rate = validated_data.get("hourly_rate")
        profile.is_available = validated_data.get("is_available", True)
        profile.save()
        return profile


class TrainerUpdateSerializer(serializers.Serializer):
    """Admin serializer to update Trainer user & profile details."""

    first_name = serializers.CharField(max_length=100, required=False)
    last_name = serializers.CharField(max_length=100, required=False)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    bio = serializers.CharField(required=False, allow_blank=True)
    is_active = serializers.BooleanField(required=False)

    specialization = serializers.CharField(max_length=150, required=False)
    certification = serializers.CharField(max_length=200, required=False, allow_blank=True)
    experience_years = serializers.IntegerField(min_value=0, max_value=60, required=False)
    hourly_rate = serializers.DecimalField(
        max_digits=8, decimal_places=2, required=False, allow_null=True, min_value=0
    )
    is_available = serializers.BooleanField(required=False)

    @transaction.atomic
    def update(self, instance, validated_data):
        user = instance.user
        for field in ("first_name", "last_name", "phone", "bio", "is_active"):
            if field in validated_data:
                setattr(user, field, validated_data[field])
        user.save()

        for field in ("specialization", "certification", "experience_years", "hourly_rate", "is_available"):
            if field in validated_data:
                setattr(instance, field, validated_data[field])
        instance.save()
        return instance


class TrainerSelfUpdateSerializer(serializers.ModelSerializer):
    """Fields a Trainer is allowed to update on their own TrainerProfile."""

    class Meta:
        model = TrainerProfile
        fields = ("specialization", "certification", "experience_years", "is_available")
