from django.urls import path

from .views import (
    ExerciseCreateView,
    ExerciseDeleteView,
    ProgressSummaryView,
    ScheduleCreateView,
    ScheduleDeleteView,
    WorkoutPlanDetailView,
    WorkoutPlanListCreateView,
    WorkoutProgressListCreateView,
)

app_name = "workouts"

urlpatterns = [
    path("plans/", WorkoutPlanListCreateView.as_view(), name="plan-list-create"),
    path("plans/<int:pk>/", WorkoutPlanDetailView.as_view(), name="plan-detail"),
    path("plans/<int:plan_id>/exercises/", ExerciseCreateView.as_view(), name="exercise-create"),
    path("exercises/<int:pk>/", ExerciseDeleteView.as_view(), name="exercise-delete"),
    path("plans/<int:plan_id>/schedules/", ScheduleCreateView.as_view(), name="schedule-create"),
    path("schedules/<int:pk>/", ScheduleDeleteView.as_view(), name="schedule-delete"),
    path("progress/", WorkoutProgressListCreateView.as_view(), name="progress-list-create"),
    path("progress/summary/", ProgressSummaryView.as_view(), name="progress-summary"),
]
