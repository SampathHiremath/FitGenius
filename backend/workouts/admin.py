from django.contrib import admin

from .models import Exercise, WorkoutPlan, WorkoutProgress, WorkoutSchedule


class ExerciseInline(admin.TabularInline):
    model = Exercise
    extra = 1


class ScheduleInline(admin.TabularInline):
    model = WorkoutSchedule
    extra = 1


@admin.register(WorkoutPlan)
class WorkoutPlanAdmin(admin.ModelAdmin):
    list_display = ["title", "goal", "difficulty", "assigned_member", "is_active"]
    list_filter = ["goal", "difficulty", "is_active"]
    inlines = [ExerciseInline, ScheduleInline]


@admin.register(WorkoutProgress)
class WorkoutProgressAdmin(admin.ModelAdmin):
    list_display = ["member", "workout_plan", "workout_date", "completed", "body_weight_kg"]
    list_filter = ["completed", "workout_date"]
