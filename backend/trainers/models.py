"""
Trainer profile model extending the custom User model for users with role='trainer'.
"""
from django.conf import settings
from django.db import models


class TrainerProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="trainer_profile",
    )
    specialization = models.CharField(max_length=150, blank=True, default="General Fitness")
    certification = models.CharField(max_length=200, blank=True, default="")
    experience_years = models.PositiveIntegerField(default=0)
    hourly_rate = models.DecimalField(
        max_digits=8, decimal_places=2, null=True, blank=True
    )
    is_available = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "trainers_profile"
        ordering = ["-created_at"]
        verbose_name = "Trainer Profile"
        verbose_name_plural = "Trainer Profiles"

    def __str__(self):
        return f"Coach {self.user.full_name} ({self.specialization})"
