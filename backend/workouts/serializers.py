from rest_framework import serializers

from members.models import MemberProfile

from .models import Exercise, WorkoutPlan, WorkoutProgress, WorkoutSchedule


class ExerciseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Exercise
        fields = (
            "id",
            "workout_plan",
            "name",
            "target_muscle_group",
            "sets",
            "reps",
            "rest_seconds",
            "order",
            "notes",
        )
        read_only_fields = ("id", "workout_plan")


class WorkoutScheduleSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkoutSchedule
        fields = (
            "id",
            "workout_plan",
            "day_of_week",
            "session_title",
            "duration_minutes",
            "notes",
        )
        read_only_fields = ("id", "workout_plan")


class WorkoutPlanSerializer(serializers.ModelSerializer):
    exercises = ExerciseSerializer(many=True, read_only=True)
    schedules = WorkoutScheduleSerializer(many=True, read_only=True)
    created_by_name = serializers.SerializerMethodField()
    assigned_member_name = serializers.SerializerMethodField()
    assigned_member_code = serializers.SerializerMethodField()

    class Meta:
        model = WorkoutPlan
        fields = (
            "id",
            "title",
            "description",
            "goal",
            "difficulty",
            "duration_weeks",
            "created_by",
            "created_by_name",
            "assigned_member",
            "assigned_member_name",
            "assigned_member_code",
            "is_active",
            "exercises",
            "schedules",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "created_by",
            "created_by_name",
            "assigned_member_name",
            "assigned_member_code",
            "exercises",
            "schedules",
            "created_at",
            "updated_at",
        )

    def get_created_by_name(self, obj):
        return obj.created_by.full_name if obj.created_by else None

    def get_assigned_member_name(self, obj):
        return obj.assigned_member.user.full_name if obj.assigned_member else None

    def get_assigned_member_code(self, obj):
        return obj.assigned_member.member_code if obj.assigned_member else None

    def validate_assigned_member(self, member):
        request = self.context.get("request")
        if member and request and request.user.role == "trainer":
            if not member.assigned_trainer or member.assigned_trainer.user_id != request.user.id:
                raise serializers.ValidationError(
                    "Trainers can only assign workout plans to their own assigned members."
                )
        return member


class WorkoutProgressSerializer(serializers.ModelSerializer):
    member_name = serializers.CharField(source="member.user.full_name", read_only=True)
    member_code = serializers.CharField(source="member.member_code", read_only=True)
    workout_plan_title = serializers.SerializerMethodField()
    member = serializers.PrimaryKeyRelatedField(
        queryset=MemberProfile.objects.all(), required=False
    )

    class Meta:
        model = WorkoutProgress
        fields = (
            "id",
            "member",
            "member_name",
            "member_code",
            "workout_plan",
            "workout_plan_title",
            "workout_date",
            "completed",
            "duration_minutes",
            "body_weight_kg",
            "notes",
            "created_at",
        )
        read_only_fields = (
            "id",
            "member_name",
            "member_code",
            "workout_plan_title",
            "created_at",
        )

    def get_workout_plan_title(self, obj):
        return obj.workout_plan.title if obj.workout_plan else None
