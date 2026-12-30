from datetime import timedelta

from django.db import transaction
from django.db.models import Count, Q
from django.db.models.functions import TruncWeek
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdminOrTrainer
from members.models import MemberProfile

from .models import Exercise, WorkoutPlan, WorkoutProgress, WorkoutSchedule
from .serializers import (
    ExerciseSerializer,
    WorkoutPlanSerializer,
    WorkoutProgressSerializer,
    WorkoutScheduleSerializer,
)


def _plan_queryset():
    return (
        WorkoutPlan.objects.select_related("created_by", "assigned_member", "assigned_member__user")
        .prefetch_related("exercises", "schedules")
        .order_by("-created_at")
    )


def _assert_can_manage_plan(user, plan):
    if user.role == User.Role.ADMIN:
        return
    if user.role == User.Role.TRAINER:
        if plan.created_by_id == user.id:
            return
        if plan.assigned_member and plan.assigned_member.assigned_trainer:
            if plan.assigned_member.assigned_trainer.user_id == user.id:
                return
    raise PermissionDenied("You do not have permission to manage this workout plan.")


def _assert_can_view_member(user, member):
    if user.role == User.Role.ADMIN:
        return
    if user.role == User.Role.TRAINER:
        if member.assigned_trainer and member.assigned_trainer.user_id == user.id:
            return
    if user.role == User.Role.MEMBER and member.user_id == user.id:
        return
    raise PermissionDenied("You do not have access to this member's progress.")


class WorkoutPlanListCreateView(generics.ListCreateAPIView):
    serializer_class = WorkoutPlanSerializer
    filterset_fields = ["goal", "difficulty", "assigned_member", "is_active"]
    search_fields = ["title", "description", "assigned_member__user__first_name", "assigned_member__member_code"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdminOrTrainer()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = _plan_queryset()
        user = self.request.user
        if user.role == User.Role.ADMIN:
            return qs
        if user.role == User.Role.TRAINER:
            return qs.filter(
                Q(created_by=user) | Q(assigned_member__assigned_trainer__user=user)
            ).distinct()
        return qs.filter(assigned_member__user=user, is_active=True)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class WorkoutPlanDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = WorkoutPlanSerializer
    queryset = _plan_queryset()
    permission_classes = [IsAuthenticated]

    def retrieve(self, request, *args, **kwargs):
        plan = self.get_object()
        if request.user.role == User.Role.MEMBER:
            if not plan.assigned_member or plan.assigned_member.user_id != request.user.id:
                raise PermissionDenied("You can only view workout plans assigned to you.")
        else:
            _assert_can_manage_plan(request.user, plan)
        return Response(self.get_serializer(plan).data)

    def update(self, request, *args, **kwargs):
        plan = self.get_object()
        _assert_can_manage_plan(request.user, plan)
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        plan = self.get_object()
        _assert_can_manage_plan(request.user, plan)
        return super().destroy(request, *args, **kwargs)


class ExerciseCreateView(APIView):
    permission_classes = [IsAdminOrTrainer]

    def post(self, request, plan_id):
        try:
            plan = WorkoutPlan.objects.select_related("assigned_member__assigned_trainer").get(pk=plan_id)
        except WorkoutPlan.DoesNotExist:
            return Response({"detail": "Workout plan not found."}, status=status.HTTP_404_NOT_FOUND)
        _assert_can_manage_plan(request.user, plan)

        serializer = ExerciseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        exercise = serializer.save(workout_plan=plan)
        return Response(ExerciseSerializer(exercise).data, status=status.HTTP_201_CREATED)


class ExerciseDeleteView(APIView):
    permission_classes = [IsAdminOrTrainer]

    def delete(self, request, pk):
        try:
            exercise = Exercise.objects.select_related(
                "workout_plan", "workout_plan__assigned_member__assigned_trainer"
            ).get(pk=pk)
        except Exercise.DoesNotExist:
            return Response({"detail": "Exercise not found."}, status=status.HTTP_404_NOT_FOUND)
        _assert_can_manage_plan(request.user, exercise.workout_plan)
        exercise.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ScheduleCreateView(APIView):
    permission_classes = [IsAdminOrTrainer]

    def post(self, request, plan_id):
        try:
            plan = WorkoutPlan.objects.select_related("assigned_member__assigned_trainer").get(pk=plan_id)
        except WorkoutPlan.DoesNotExist:
            return Response({"detail": "Workout plan not found."}, status=status.HTTP_404_NOT_FOUND)
        _assert_can_manage_plan(request.user, plan)

        serializer = WorkoutScheduleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        schedule = serializer.save(workout_plan=plan)
        return Response(WorkoutScheduleSerializer(schedule).data, status=status.HTTP_201_CREATED)


class ScheduleDeleteView(APIView):
    permission_classes = [IsAdminOrTrainer]

    def delete(self, request, pk):
        try:
            schedule = WorkoutSchedule.objects.select_related(
                "workout_plan", "workout_plan__assigned_member__assigned_trainer"
            ).get(pk=pk)
        except WorkoutSchedule.DoesNotExist:
            return Response({"detail": "Schedule entry not found."}, status=status.HTTP_404_NOT_FOUND)
        _assert_can_manage_plan(request.user, schedule.workout_plan)
        schedule.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class WorkoutProgressListCreateView(generics.ListCreateAPIView):
    serializer_class = WorkoutProgressSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["member", "workout_plan", "completed"]

    def get_queryset(self):
        qs = WorkoutProgress.objects.select_related(
            "member", "member__user", "workout_plan"
        ).order_by("-workout_date", "-created_at")
        user = self.request.user
        if user.role == User.Role.ADMIN:
            return qs
        if user.role == User.Role.TRAINER:
            return qs.filter(member__assigned_trainer__user=user)
        return qs.filter(member__user=user)

    @transaction.atomic
    def perform_create(self, serializer):
        user = self.request.user
        if user.role == User.Role.MEMBER:
            member, _ = MemberProfile.objects.get_or_create(user=user)
        else:
            member = serializer.validated_data.get("member")
            if not member:
                raise ValidationError({"member": "member is required."})
            _assert_can_view_member(user, member)

        progress = serializer.save(member=member)
        if progress.body_weight_kg is not None:
            member.current_weight_kg = progress.body_weight_kg
            member.save(update_fields=["current_weight_kg", "updated_at"])


class ProgressSummaryView(APIView):
    """
    GET /api/v1/workouts/progress/summary/?member=<id>
    Returns KPIs and Recharts-ready weight & weekly consistency series.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        member_id = request.query_params.get("member")

        if user.role == User.Role.MEMBER:
            member, _ = MemberProfile.objects.get_or_create(user=user)
        else:
            if not member_id:
                return Response(
                    {"detail": "member query parameter is required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            try:
                member = MemberProfile.objects.select_related("assigned_trainer").get(pk=member_id)
            except MemberProfile.DoesNotExist:
                return Response({"detail": "Member not found."}, status=status.HTTP_404_NOT_FOUND)
            _assert_can_view_member(user, member)

        today = timezone.localdate()
        logs = WorkoutProgress.objects.filter(member=member)
        completed_logs = logs.filter(completed=True)

        weight_logs = list(
            logs.filter(body_weight_kg__isnull=False)
            .order_by("workout_date", "created_at")
            .values("workout_date", "body_weight_kg")
        )
        weight_trend = [
            {"date": row["workout_date"].isoformat(), "weight_kg": float(row["body_weight_kg"])}
            for row in weight_logs
        ]
        latest_weight = weight_trend[-1]["weight_kg"] if weight_trend else (
            float(member.current_weight_kg) if member.current_weight_kg is not None else None
        )
        weight_change = (
            round(weight_trend[-1]["weight_kg"] - weight_trend[0]["weight_kg"], 2)
            if len(weight_trend) >= 2
            else 0.0
        )

        eight_weeks_ago = today - timedelta(weeks=7)
        weekly_raw = (
            completed_logs.filter(workout_date__gte=eight_weeks_ago)
            .annotate(week=TruncWeek("workout_date"))
            .values("week")
            .annotate(count=Count("id"))
            .order_by("week")
        )
        weekly_workouts = [
            {"week": row["week"].strftime("%b %d"), "workouts": row["count"]}
            for row in weekly_raw
        ]

        return Response(
            {
                "member_id": member.id,
                "total_workouts_completed": completed_logs.count(),
                "this_month_workouts": completed_logs.filter(
                    workout_date__year=today.year, workout_date__month=today.month
                ).count(),
                "latest_weight_kg": latest_weight,
                "weight_change_kg": weight_change,
                "weight_trend": weight_trend,
                "weekly_workouts": weekly_workouts,
            },
            status=status.HTTP_200_OK,
        )
