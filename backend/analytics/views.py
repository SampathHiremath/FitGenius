"""
Admin-only analytics endpoints aggregating real MySQL records across
members, trainers, memberships, attendance, payments, workouts, and AI usage.
"""
from datetime import timedelta
from decimal import Decimal

from django.db.models import Count, Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdmin
from ai_assistant.models import (
    AIConversation,
    GeneratedNutritionPlan,
    GeneratedWorkoutPlan,
)
from attendance.models import Attendance
from members.models import MemberProfile
from members.serializers import MemberProfileSerializer
from memberships.models import MemberSubscription
from memberships.views import _sync_expired_subscriptions
from payments.models import Payment
from trainers.models import TrainerProfile
from workouts.models import WorkoutPlan, WorkoutProgress


class DashboardStatsView(APIView):
    """GET /api/v1/analytics/dashboard/ — Unified Admin KPI snapshot."""

    permission_classes = [IsAdmin]

    def get(self, request):
        _sync_expired_subscriptions()
        today = timezone.localdate()

        completed_payments = Payment.objects.filter(status=Payment.Status.COMPLETED)
        monthly_revenue = completed_payments.filter(
            payment_date__year=today.year, payment_date__month=today.month
        ).aggregate(total=Sum("amount"))["total"] or Decimal("0.00")
        total_revenue = completed_payments.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

        recent_members = MemberProfile.objects.select_related(
            "user", "assigned_trainer", "assigned_trainer__user"
        ).order_by("-created_at")[:5]

        return Response(
            {
                "total_members": MemberProfile.objects.count(),
                "total_trainers": TrainerProfile.objects.count(),
                "available_trainers": TrainerProfile.objects.filter(is_available=True).count(),
                "active_memberships": MemberSubscription.objects.filter(status=MemberSubscription.Status.ACTIVE).count(),
                "expired_memberships": MemberSubscription.objects.filter(status=MemberSubscription.Status.EXPIRED).count(),
                "pending_memberships": MemberSubscription.objects.filter(status=MemberSubscription.Status.PENDING).count(),
                "monthly_revenue": float(monthly_revenue),
                "total_revenue": float(total_revenue),
                "today_check_ins": Attendance.objects.filter(date=today).count(),
                "currently_checked_in": Attendance.objects.filter(check_out_time__isnull=True).count(),
                "this_month_visits": Attendance.objects.filter(date__year=today.year, date__month=today.month).count(),
                "workout_plans_count": WorkoutPlan.objects.count(),
                "logged_workouts_count": WorkoutProgress.objects.filter(completed=True).count(),
                "ai_conversations_count": AIConversation.objects.count(),
                "ai_saved_plans_count": (
                    GeneratedWorkoutPlan.objects.count() + GeneratedNutritionPlan.objects.count()
                ),
                "recent_members": MemberProfileSerializer(
                    recent_members, many=True, context={"request": request}
                ).data,
            },
            status=status.HTTP_200_OK,
        )


class MembershipAnalyticsView(APIView):
    """GET /api/v1/analytics/memberships/ — Breakdown by status and plan."""

    permission_classes = [IsAdmin]

    def get(self, request):
        _sync_expired_subscriptions()
        by_status = [
            {"name": row["status"].title(), "count": row["count"]}
            for row in MemberSubscription.objects.values("status").annotate(count=Count("id")).order_by("status")
        ]
        by_plan = [
            {"plan": row["plan__name"], "count": row["count"]}
            for row in MemberSubscription.objects.values("plan__name").annotate(count=Count("id")).order_by("-count")
        ]
        return Response({"by_status": by_status, "by_plan": by_plan}, status=status.HTTP_200_OK)


class AttendanceAnalyticsView(APIView):
    """GET /api/v1/analytics/attendance/ — 14-day daily visit trend."""

    permission_classes = [IsAdmin]

    def get(self, request):
        today = timezone.localdate()
        start = today - timedelta(days=13)
        raw = (
            Attendance.objects.filter(date__gte=start)
            .values("date")
            .annotate(visits=Count("id"))
            .order_by("date")
        )
        lookup = {row["date"].isoformat(): row["visits"] for row in raw}
        daily_trend = [
            {
                "date": (start + timedelta(days=i)).strftime("%b %d"),
                "visits": lookup.get((start + timedelta(days=i)).isoformat(), 0),
            }
            for i in range(14)
        ]
        return Response(
            {
                "today_check_ins": Attendance.objects.filter(date=today).count(),
                "currently_checked_in": Attendance.objects.filter(check_out_time__isnull=True).count(),
                "daily_trend": daily_trend,
            },
            status=status.HTTP_200_OK,
        )


class RevenueAnalyticsView(APIView):
    """GET /api/v1/analytics/revenue/ — 6-month revenue trend & method breakdown."""

    permission_classes = [IsAdmin]

    def get(self, request):
        completed = Payment.objects.filter(status=Payment.Status.COMPLETED)
        monthly_raw = (
            completed.annotate(month=TruncMonth("payment_date"))
            .values("month")
            .annotate(revenue=Sum("amount"))
            .order_by("month")
        )
        monthly_trend = [
            {"month": row["month"].strftime("%b %Y"), "revenue": float(row["revenue"])}
            for row in monthly_raw
        ][-6:]

        by_method = [
            {"method": row["payment_method"].replace("_", " ").upper(), "total": float(row["total"])}
            for row in completed.values("payment_method").annotate(total=Sum("amount")).order_by("-total")
        ]
        return Response(
            {"monthly_trend": monthly_trend, "by_method": by_method},
            status=status.HTTP_200_OK,
        )
