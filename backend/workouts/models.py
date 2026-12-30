"""
Workout plan, exercise, weekly schedule, and member progress tracking models.
"""
from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone

from members.models import MemberProfile


class WorkoutPlan(models.Model):
    class Goal(models.TextChoices):
        WEIGHT_LOSS = "weight_loss", "Weight Loss"
        MUSCLE_GAIN = "muscle_gain", "Muscle Gain"
        STRENGTH = "strength", "Strength"
        ENDURANCE = "endurance", "Endurance"
        FLEXIBILITY = "flexibility", "Flexibility"
        GENERAL_FITNESS = "general_fitness", "General Fitness"

    class Difficulty(models.TextChoices):
        BEGINNER = "beginner", "Beginner"
        INTERMEDIATE = "intermediate", "Intermediate"
        ADVANCED = "advanced", "Advanced"

    title = models.CharField(max_length=150)
    description = models.TextField(blank=True, default="")
    goal = models.CharField(
        max_length=30, choices=Goal.choices, default=Goal.GENERAL_FITNESS, db_index=True
    )
    difficulty = models.CharField(
        max_length=20, choices=Difficulty.choices, default=Difficulty.BEGINNER
    )
    duration_weeks = models.PositiveIntegerField(
        default=4, validators=[MinValueValidator(1)]
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_workout_plans",
    )
    assigned_member = models.ForeignKey(
        MemberProfile,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="workout_plans",
    )
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "workouts_plan"
        ordering = ["-created_at"]

    def __str__(self):
        target = self.assigned_member.member_code if self.assigned_member else "Template"
        return f"{self.title} ({target})"


class Exercise(models.Model):
    workout_plan = models.ForeignKey(
        WorkoutPlan, on_delete=models.CASCADE, related_name="exercises"
    )
    name = models.CharField(max_length=120)
    target_muscle_group = models.CharField(max_length=100, blank=True, default="")
    sets = models.PositiveIntegerField(default=3, validators=[MinValueValidator(1)])
    reps = models.CharField(max_length=30, default="10-12")
    rest_seconds = models.PositiveIntegerField(default=60)
    order = models.PositiveIntegerField(default=1)
    notes = models.CharField(max_length=255, blank=True, default="")

    class Meta:
        db_table = "workouts_exercise"
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.name} ({self.sets}x{self.reps})"


class WorkoutSchedule(models.Model):
    class DayOfWeek(models.TextChoices):
        MONDAY = "monday", "Monday"
        TUESDAY = "tuesday", "Tuesday"
        WEDNESDAY = "wednesday", "Wednesday"
        THURSDAY = "thursday", "Thursday"
        FRIDAY = "friday", "Friday"
        SATURDAY = "saturday", "Saturday"
        SUNDAY = "sunday", "Sunday"

    workout_plan = models.ForeignKey(
        WorkoutPlan, on_delete=models.CASCADE, related_name="schedules"
    )
    day_of_week = models.CharField(max_length=15, choices=DayOfWeek.choices)
    session_title = models.CharField(max_length=120)
    duration_minutes = models.PositiveIntegerField(
        default=45, validators=[MinValueValidator(5)]
    )
    notes = models.CharField(max_length=255, blank=True, default="")

    class Meta:
        db_table = "workouts_schedule"
        ordering = ["id"]

    def __str__(self):
        return f"{self.day_of_week.title()} - {self.session_title}"


class WorkoutProgress(models.Model):
    member = models.ForeignKey(
        MemberProfile, on_delete=models.CASCADE, related_name="workout_progress"
    )
    workout_plan = models.ForeignKey(
        WorkoutPlan,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="progress_logs",
    )
    workout_date = models.DateField(default=timezone.localdate, db_index=True)
    completed = models.BooleanField(default=True)
    duration_minutes = models.PositiveIntegerField(null=True, blank=True)
    body_weight_kg = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("20.00"))],
    )
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "workouts_progress"
        ordering = ["-workout_date", "-created_at"]

    def __str__(self):
        return f"{self.member.member_code} - {self.workout_date} ({'Done' if self.completed else 'Pending'})"
