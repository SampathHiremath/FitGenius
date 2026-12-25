"""
Member profile model extending the custom User model for users with role='member'.
"""
from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from trainers.models import TrainerProfile


class MemberProfile(models.Model):
    class FitnessGoal(models.TextChoices):
        WEIGHT_LOSS = "weight_loss", "Weight Loss"
        MUSCLE_GAIN = "muscle_gain", "Muscle Gain"
        STRENGTH = "strength", "Strength"
        ENDURANCE = "endurance", "Endurance"
        FLEXIBILITY = "flexibility", "Flexibility"
        GENERAL_FITNESS = "general_fitness", "General Fitness"

    class ExperienceLevel(models.TextChoices):
        BEGINNER = "beginner", "Beginner"
        INTERMEDIATE = "intermediate", "Intermediate"
        ADVANCED = "advanced", "Advanced"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="member_profile",
    )
    member_code = models.CharField(max_length=20, unique=True, blank=True, db_index=True)
    fitness_goal = models.CharField(
        max_length=30,
        choices=FitnessGoal.choices,
        default=FitnessGoal.GENERAL_FITNESS,
        db_index=True,
    )
    experience_level = models.CharField(
        max_length=20,
        choices=ExperienceLevel.choices,
        default=ExperienceLevel.BEGINNER,
        db_index=True,
    )
    height_cm = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("50.00"))],
    )
    current_weight_kg = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("20.00"))],
    )
    target_weight_kg = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("20.00"))],
    )
    medical_notes = models.TextField(blank=True, default="")
    emergency_contact_name = models.CharField(max_length=120, blank=True, default="")
    emergency_contact_phone = models.CharField(max_length=20, blank=True, default="")

    assigned_trainer = models.ForeignKey(
        TrainerProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_members",
    )
    trainer_notes = models.TextField(blank=True, default="")

    joined_date = models.DateField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "members_profile"
        ordering = ["-created_at"]
        verbose_name = "Member Profile"
        verbose_name_plural = "Member Profiles"

    def __str__(self):
        return f"{self.member_code or 'NEW'} - {self.user.full_name}"

    def save(self, *args, **kwargs):
        creating = self._state.adding
        super().save(*args, **kwargs)
        if creating and not self.member_code:
            self.member_code = f"FG-{self.pk:05d}"
            super().save(update_fields=["member_code"])

    @property
    def bmi(self):
        if self.height_cm and self.current_weight_kg and self.height_cm > 0:
            height_m = float(self.height_cm) / 100.0
            return round(float(self.current_weight_kg) / (height_m * height_m), 1)
        return None
