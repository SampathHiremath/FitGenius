from rest_framework import serializers

from .models import (
    AIConversation,
    AIMessage,
    GeneratedNutritionPlan,
    GeneratedWorkoutPlan,
)


class AIMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIMessage
        fields = ("id", "role", "content", "created_at")
        read_only_fields = fields


class AIConversationSummarySerializer(serializers.ModelSerializer):
    message_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = AIConversation
        fields = ("id", "title", "message_count", "created_at", "updated_at")
        read_only_fields = fields


class AIConversationDetailSerializer(serializers.ModelSerializer):
    messages = AIMessageSerializer(many=True, read_only=True)

    class Meta:
        model = AIConversation
        fields = ("id", "title", "messages", "created_at", "updated_at")
        read_only_fields = fields


class ChatRequestSerializer(serializers.Serializer):
    message = serializers.CharField(min_length=2, max_length=2000, trim_whitespace=True)
    conversation_id = serializers.IntegerField(required=False, allow_null=True)


class WorkoutGeneratorInputSerializer(serializers.Serializer):
    age = serializers.IntegerField(min_value=13, max_value=100)
    fitness_goal = serializers.ChoiceField(
        choices=[
            ("weight_loss", "Weight Loss"),
            ("muscle_gain", "Muscle Gain"),
            ("strength", "Strength"),
            ("general_fitness", "General Fitness"),
        ]
    )
    experience_level = serializers.ChoiceField(
        choices=[
            ("beginner", "Beginner"),
            ("intermediate", "Intermediate"),
            ("advanced", "Advanced"),
        ]
    )
    days_per_week = serializers.IntegerField(min_value=1, max_value=7)
    workout_duration_minutes = serializers.IntegerField(min_value=15, max_value=180)
    equipment = serializers.CharField(max_length=250, trim_whitespace=True)
    exercise_preferences = serializers.CharField(
        max_length=500, required=False, allow_blank=True, default=""
    )


class NutritionGeneratorInputSerializer(serializers.Serializer):
    fitness_goal = serializers.ChoiceField(
        choices=[
            ("weight_loss", "Weight Loss"),
            ("muscle_gain", "Muscle Gain"),
            ("strength", "Strength"),
            ("general_fitness", "General Fitness"),
        ]
    )
    dietary_preference = serializers.ChoiceField(
        choices=[
            ("vegetarian", "Vegetarian"),
            ("non_vegetarian", "Non-Vegetarian"),
            ("vegan", "Vegan"),
        ]
    )
    food_allergies = serializers.CharField(
        max_length=300, required=False, allow_blank=True, default=""
    )
    food_preferences = serializers.CharField(
        max_length=400, required=False, allow_blank=True, default=""
    )
    activity_level = serializers.ChoiceField(
        choices=[
            ("sedentary", "Sedentary"),
            ("lightly_active", "Lightly Active"),
            ("moderately_active", "Moderately Active"),
            ("very_active", "Very Active"),
        ]
    )


class GeneratedWorkoutPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = GeneratedWorkoutPlan
        fields = ("id", "title", "input_parameters", "plan_data", "model_name", "created_at")
        read_only_fields = ("id", "created_at")


class GeneratedNutritionPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = GeneratedNutritionPlan
        fields = ("id", "title", "input_parameters", "plan_data", "model_name", "created_at")
        read_only_fields = ("id", "created_at")
