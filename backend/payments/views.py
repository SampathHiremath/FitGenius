from decimal import Decimal

from django.db import transaction
from django.db.models import Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdmin, IsMember
from members.models import MemberProfile
from memberships.models import MemberSubscription

from .models import Payment
from .serializers import PaymentSerializer


def _payment_queryset():
    return Payment.objects.select_related(
        "member", "member__user", "subscription", "subscription__plan", "recorded_by"
    ).order_by("-payment_date", "-created_at")


class PaymentListCreateView(generics.ListCreateAPIView):
    """
    GET /api/v1/payments/ — Admin sees all payments; Member sees own only.
    POST /api/v1/payments/ — Admin records a payment (activates pending subscription if completed).
    """

    serializer_class = PaymentSerializer
    filterset_fields = ["status", "payment_method", "member"]
    search_fields = ["receipt_number", "reference_number", "member__member_code", "member__user__first_name", "member__user__last_name"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdmin()]
        return [IsAuthenticated()]

    def list(self, request, *args, **kwargs):
        if request.user.role == User.Role.TRAINER:
            raise PermissionDenied("Trainers do not have access to billing records.")
        return super().list(request, *args, **kwargs)

    def get_queryset(self):
        user = self.request.user
        qs = _payment_queryset()
        date_from = self.request.query_params.get("date_from")
        date_to = self.request.query_params.get("date_to")
        if date_from:
            qs = qs.filter(payment_date__gte=date_from)
        if date_to:
            qs = qs.filter(payment_date__lte=date_to)

        if user.role == User.Role.ADMIN:
            return qs
        if user.role == User.Role.MEMBER:
            return qs.filter(member__user=user)
        return qs.none()

    @transaction.atomic
    def perform_create(self, serializer):
        payment = serializer.save(recorded_by=self.request.user)
        if (
            payment.status == Payment.Status.COMPLETED
            and payment.subscription
            and payment.subscription.status == MemberSubscription.Status.PENDING
            and not payment.subscription.is_expired_by_date
        ):
            payment.subscription.status = MemberSubscription.Status.ACTIVE
            payment.subscription.save(update_fields=["status", "updated_at"])


class PaymentDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PaymentSerializer
    queryset = _payment_queryset()

    def get_permissions(self):
        if self.request.method in ("PUT", "PATCH", "DELETE"):
            return [IsAdmin()]
        return super().get_permissions()

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        if request.user.role == User.Role.ADMIN:
            return Response(self.get_serializer(instance).data)
        if request.user.role == User.Role.MEMBER and instance.member.user_id == request.user.id:
            return Response(self.get_serializer(instance).data)
        raise PermissionDenied("You do not have permission to view this payment record.")


class MyPaymentsView(APIView):
    """GET /api/v1/payments/my-payments/ — Member views own payment history & total paid."""

    permission_classes = [IsMember]

    def get(self, request):
        profile, _ = MemberProfile.objects.get_or_create(user=request.user)
        payments = _payment_queryset().filter(member=profile)
        total_paid = payments.filter(status=Payment.Status.COMPLETED).aggregate(
            total=Sum("amount")
        )["total"] or Decimal("0.00")
        return Response(
            {
                "total_paid": str(total_paid),
                "payments": PaymentSerializer(payments, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class RevenueSummaryView(APIView):
    """GET /api/v1/payments/revenue-summary/ — Admin revenue totals & monthly breakdown."""

    permission_classes = [IsAdmin]

    def get(self, request):
        today = timezone.localdate()
        completed_qs = Payment.objects.filter(status=Payment.Status.COMPLETED)

        total_revenue = completed_qs.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")
        monthly_revenue = completed_qs.filter(
            payment_date__year=today.year,
            payment_date__month=today.month,
        ).aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

        monthly_rows = (
            completed_qs.annotate(month=TruncMonth("payment_date"))
            .values("month")
            .annotate(total=Sum("amount"))
            .order_by("month")
        )
        monthly_breakdown = [
            {
                "month": row["month"].strftime("%Y-%m"),
                "total": float(row["total"]),
            }
            for row in monthly_rows
        ][-6:]

        return Response(
            {
                "total_revenue": float(total_revenue),
                "monthly_revenue": float(monthly_revenue),
                "completed_count": completed_qs.count(),
                "pending_count": Payment.objects.filter(status=Payment.Status.PENDING).count(),
                "monthly_breakdown": monthly_breakdown,
            },
            status=status.HTTP_200_OK,
        )
