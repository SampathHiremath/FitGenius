from datetime import timedelta

from django.db import transaction
from django.db.models import Count
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdmin, IsMember
from members.models import MemberProfile

from .models import Attendance
from .serializers import AttendanceSerializer


def _attendance_queryset():
    return Attendance.objects.select_related(
        "member", "member__user", "member__assigned_trainer"
    ).order_by("-check_in_time")


class AttendanceListView(generics.ListAPIView):
    """
    GET /api/v1/attendance/ — Role-scoped attendance log:
    - Admin: all records
    - Trainer: assigned members only
    - Member: own records only
    """

    serializer_class = AttendanceSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["member", "date"]
    search_fields = ["member__member_code", "member__user__first_name", "member__user__last_name"]

    def get_queryset(self):
        user = self.request.user
        qs = _attendance_queryset()
        date_from = self.request.query_params.get("date_from")
        date_to = self.request.query_params.get("date_to")
        if date_from:
            qs = qs.filter(date__gte=date_from)
        if date_to:
            qs = qs.filter(date__lte=date_to)

        if user.role == User.Role.ADMIN:
            return qs
        if user.role == User.Role.TRAINER:
            return qs.filter(member__assigned_trainer__user=user)
        return qs.filter(member__user=user)


class CheckInView(APIView):
    """
    POST /api/v1/attendance/check-in/ — Member checks self in, or Admin checks in `member_id`.
    Locks the MemberProfile row with select_for_update() to prevent duplicate active sessions.
    """

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        user = request.user
        if user.role == User.Role.MEMBER:
            member_profile, _ = MemberProfile.objects.get_or_create(user=user)
            member = MemberProfile.objects.select_for_update().get(pk=member_profile.pk)
        elif user.role == User.Role.ADMIN:
            member_id = request.data.get("member_id")
            if not member_id:
                return Response(
                    {"detail": "member_id is required for Admin check-in."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            try:
                member = MemberProfile.objects.select_for_update().get(pk=member_id)
            except MemberProfile.DoesNotExist:
                return Response({"detail": "Member not found."}, status=status.HTTP_404_NOT_FOUND)
        else:
            return Response(
                {"detail": "Only Members or Admins can record check-ins."},
                status=status.HTTP_403_FORBIDDEN,
            )

        existing_open = Attendance.objects.filter(
            member=member, check_out_time__isnull=True
        ).first()
        if existing_open:
            return Response(
                {
                    "detail": "Member is already checked in. Please check out before starting a new session.",
                    "active_session": AttendanceSerializer(existing_open).data,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        notes = str(request.data.get("notes", ""))[:255]
        record = Attendance.objects.create(
            member=member,
            date=timezone.localdate(),
            check_in_time=timezone.now(),
            notes=notes,
            recorded_by=user,
        )
        return Response(
            {
                "message": "Checked in successfully.",
                "attendance": AttendanceSerializer(record).data,
            },
            status=status.HTTP_201_CREATED,
        )


class CheckOutView(APIView):
    """
    POST /api/v1/attendance/check-out/ — Closes an active attendance session.
    """

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        user = request.user
        if user.role == User.Role.MEMBER:
            member_profile, _ = MemberProfile.objects.get_or_create(user=user)
            record = Attendance.objects.select_for_update().filter(
                member=member_profile, check_out_time__isnull=True
            ).first()
        elif user.role == User.Role.ADMIN:
            attendance_id = request.data.get("attendance_id")
            member_id = request.data.get("member_id")
            if attendance_id:
                record = Attendance.objects.select_for_update().filter(
                    pk=attendance_id, check_out_time__isnull=True
                ).first()
            elif member_id:
                record = Attendance.objects.select_for_update().filter(
                    member_id=member_id, check_out_time__isnull=True
                ).first()
            else:
                return Response(
                    {"detail": "Provide attendance_id or member_id."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            return Response(
                {"detail": "Only Members or Admins can record check-outs."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if not record:
            return Response(
                {"detail": "No active check-in session found."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        record.check_out_time = timezone.now()
        record.save(update_fields=["check_out_time", "updated_at"])
        return Response(
            {
                "message": "Checked out successfully.",
                "attendance": AttendanceSerializer(record).data,
            },
            status=status.HTTP_200_OK,
        )


class MyAttendanceView(APIView):
    """GET /api/v1/attendance/my-attendance/ — Member active session & history."""

    permission_classes = [IsMember]

    def get(self, request):
        today = timezone.localdate()
        profile, _ = MemberProfile.objects.get_or_create(user=request.user)
        history = _attendance_queryset().filter(member=profile)
        active = history.filter(check_out_time__isnull=True).first()
        this_month_visits = history.filter(
            date__year=today.year, date__month=today.month
        ).count()
        return Response(
            {
                "active_session": AttendanceSerializer(active).data if active else None,
                "this_month_visits": this_month_visits,
                "total_visits": history.count(),
                "history": AttendanceSerializer(history[:50], many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class AttendanceReportsView(APIView):
    """GET /api/v1/attendance/reports/ — Admin attendance metrics & 14-day trend."""

    permission_classes = [IsAdmin]

    def get(self, request):
        today = timezone.localdate()
        start_window = today - timedelta(days=13)
        qs = Attendance.objects.all()

        daily_raw = (
            qs.filter(date__gte=start_window)
            .values("date")
            .annotate(count=Count("id"))
            .order_by("date")
        )
        counts_by_day = {row["date"].isoformat(): row["count"] for row in daily_raw}
        daily_counts = [
            {
                "date": (start_window + timedelta(days=i)).isoformat(),
                "count": counts_by_day.get((start_window + timedelta(days=i)).isoformat(), 0),
            }
            for i in range(14)
        ]

        return Response(
            {
                "today_check_ins": qs.filter(date=today).count(),
                "currently_checked_in": qs.filter(check_out_time__isnull=True).count(),
                "this_month_visits": qs.filter(
                    date__year=today.year, date__month=today.month
                ).count(),
                "daily_counts": daily_counts,
            },
            status=status.HTTP_200_OK,
        )
