"""
Membership plan and member subscription models for FitGenius.
Supports monthly, quarterly, half-yearly, and yearly plans with automatic
end-date calculation and expiry tracking.
"""
from datetime import timedelta
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone

from members.models import MemberProfile

DURATION_DAYS_MAP = {
    "monthly": 30,
    "quarterly": 90,
    "half_yearly": 180,
    "yearly": 365,
}


class MembershipPlan(models.Model):
    class DurationType(models.TextChoices):
        MONTHLY = "monthly", "Monthly (30 days)"
        QUARTERLY = "quarterly", "Quarterly (90 days)"
        HALF_YEARLY = "half_yearly", "Half-Yearly (180 days)"
        YEARLY = "yearly", "Yearly (365 days)"

    name = models.CharField(max_length=100, unique=True)
    duration_type = models.CharField(
        max_length=20,
        choices=DurationType.choices,
        default=DurationType.MONTHLY,
        db_index=True,
    )
    duration_days = models.PositiveIntegerField(
        validators=[MinValueValidator(1)],
        help_text="Auto-filled from duration_type if omitted.",
    )
    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    description = models.TextField(blank=True, default="")
    features = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "memberships_plan"
        ordering = ["price", "duration_days"]

    def __str__(self):
        return f"{self.name} ({self.get_duration_type_display()} - {self.price})"

    def save(self, *args, **kwargs):
        if not self.duration_days:
            self.duration_days = DURATION_DAYS_MAP.get(self.duration_type, 30)
        super().save(*args, **kwargs)


class MemberSubscription(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        EXPIRED = "expired", "Expired"
        PENDING = "pending", "Pending"

    member = models.ForeignKey(
        MemberProfile,
        on_delete=models.CASCADE,
        related_name="subscriptions",
    )
    plan = models.ForeignKey(
        MembershipPlan,
        on_delete=models.PROTECT,
        related_name="subscriptions",
    )
    start_date = models.DateField(default=timezone.localdate)
    end_date = models.DateField(db_index=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "memberships_subscription"
        ordering = ["-end_date", "-created_at"]

    def __str__(self):
        return f"{self.member.member_code} - {self.plan.name} ({self.status})"

    def clean(self):
        if self.start_date and self.end_date and self.end_date <= self.start_date:
            raise ValidationError("End date must be after start date.")

    def save(self, *args, **kwargs):
        if self.start_date and not self.end_date and self.plan_id:
            self.end_date = self.start_date + timedelta(days=self.plan.duration_days)
        if self.status == self.Status.ACTIVE and self.end_date and self.end_date < timezone.localdate():
            self.status = self.Status.EXPIRED
        self.full_clean()
        super().save(*args, **kwargs)

    @property
    def is_expired_by_date(self) -> bool:
        return bool(self.end_date and self.end_date < timezone.localdate())

    @property
    def days_remaining(self) -> int:
        if not self.end_date:
            return 0
        delta = (self.end_date - timezone.localdate()).days
        return max(delta, 0)

    @property
    def effective_status(self) -> str:
        if self.status == self.Status.ACTIVE and self.is_expired_by_date:
            return self.Status.EXPIRED
        return self.status
