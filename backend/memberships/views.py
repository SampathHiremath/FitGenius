from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdmin, IsMember
from members.models import MemberProfile

from .models import MembershipPlan, MemberSubscription
from .serializers import (
    MembershipPlanSerializer,
    MemberSubscriptionSerializer,
    SubscriptionRenewSerializer,
)


def _sync_expired_subscriptions():
    """Keep persisted subscription statuses accurate when end_date has passed."""
    MemberSubscription.objects.filter(
        status=MemberSubscription.Status.ACTIVE,
        end_date__lt=timezone.localdate(),
    ).update(status=MemberSubscription.Status.EXPIRED)


def _sub_queryset():
    return MemberSubscription.objects.select_related(
        "member", "member__user", "plan"
    ).order_by("-end_date", "-created_at")


class MembershipPlanListCreateView(generics.ListCreateAPIView):
    """
    GET /api/v1/memberships/plans/ — Authenticated users see active plans (Admin sees all).
    POST /api/v1/memberships/plans/ — Admin creates a plan.
    """

    serializer_class = MembershipPlanSerializer
    filterset_fields = ["duration_type", "is_active"]
    search_fields = ["name", "description"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdmin()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = MembershipPlan.objects.all().order_by("price", "duration_days")
        if self.request.user.role == User.Role.ADMIN:
            return qs
        return qs.filter(is_active=True)


class MembershipPlanDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = MembershipPlanSerializer
    queryset = MembershipPlan.objects.all()

    def get_permissions(self):
        if self.request.method in ("PUT", "PATCH", "DELETE"):
            return [IsAdmin()]
        return [IsAuthenticated()]


class SubscriptionListCreateView(generics.ListCreateAPIView):
    """
    GET /api/v1/memberships/subscriptions/ — Scoped by role.
    POST /api/v1/memberships/subscriptions/ — Admin subscribes a member.
    """

    serializer_class = MemberSubscriptionSerializer
    filterset_fields = ["status", "member", "plan"]
    search_fields = ["member__user__first_name", "member__user__last_name", "member__member_code", "plan__name"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdmin()]
        return [IsAuthenticated()]

    def get_queryset(self):
        _sync_expired_subscriptions()
        qs = _sub_queryset()
        user = self.request.user
        if user.role == User.Role.ADMIN:
            return qs
        if user.role == User.Role.TRAINER:
            return qs.filter(member__assigned_trainer__user=user)
        return qs.filter(member__user=user)


class SubscriptionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = MemberSubscriptionSerializer
    queryset = _sub_queryset()

    def get_permissions(self):
        if self.request.method in ("PUT", "PATCH", "DELETE"):
            return [IsAdmin()]
        return [IsAuthenticated()]

    def retrieve(self, request, *args, **kwargs):
        _sync_expired_subscriptions()
        instance = self.get_object()
        user = request.user
        if user.role == User.Role.MEMBER and instance.member.user_id != user.id:
            raise PermissionDenied("You can only view your own membership.")
        if user.role == User.Role.TRAINER:
            trainer = instance.member.assigned_trainer
            if not trainer or trainer.user_id != user.id:
                raise PermissionDenied("You can only view assigned members' subscriptions.")
        return Response(self.get_serializer(instance).data)


class SubscriptionRenewView(APIView):
    """
    POST /api/v1/memberships/subscriptions/<id>/renew/ — Admin renews a subscription.
    Starts from the day after current end_date if still active, else today.
    """

    permission_classes = [IsAdmin]

    @transaction.atomic
    def post(self, request, pk):
        try:
            current = _sub_queryset().select_for_update().get(pk=pk)
        except MemberSubscription.DoesNotExist:
            return Response({"detail": "Subscription not found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = SubscriptionRenewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        plan = serializer.validated_data.get("plan") or current.plan
        new_status = serializer.validated_data.get("status", MemberSubscription.Status.ACTIVE)
        notes = serializer.validated_data.get("notes", "")

        today = timezone.localdate()
        start_date = current.end_date + timedelta(days=1) if current.end_date >= today else today
        end_date = start_date + timedelta(days=plan.duration_days)

        renewed = MemberSubscription.objects.create(
            member=current.member,
            plan=plan,
            start_date=start_date,
            end_date=end_date,
            status=new_status,
            notes=notes or f"Renewed from subscription #{current.id}",
        )
        return Response(
            {
                "message": "Subscription renewed successfully.",
                "subscription": MemberSubscriptionSerializer(renewed).data,
            },
            status=status.HTTP_201_CREATED,
        )


class MyMembershipView(APIView):
    """GET /api/v1/memberships/my-membership/ — Member views current plan & history."""

    permission_classes = [IsMember]

    def get(self, request):
        _sync_expired_subscriptions()
        profile, _ = MemberProfile.objects.get_or_create(user=request.user)
        history = _sub_queryset().filter(member=profile)
        current = history.filter(status=MemberSubscription.Status.ACTIVE).first() or history.first()
        return Response(
            {
                "current_subscription": MemberSubscriptionSerializer(current).data if current else None,
                "history": MemberSubscriptionSerializer(history, many=True).data,
            },
            status=status.HTTP_200_OK,
        )
