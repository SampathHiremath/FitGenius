"""
Database models for persisting Gemini AI chat history and saved AI-generated
workout & nutrition plans per authenticated user in MySQL.
"""
from django.conf import settings
from django.db import models


class AIConversation(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ai_conversations",
    )
    title = models.CharField(max_length=150, default="New Fitness Chat")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ai_conversation"
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.user.email} - {self.title}"


class AIMessage(models.Model):
    class Role(models.TextChoices):
        USER = "user", "User"
        ASSISTANT = "assistant", "Assistant"

    conversation = models.ForeignKey(
        AIConversation,
        on_delete=models.CASCADE,
        related_name="messages",
    )
    role = models.CharField(max_length=20, choices=Role.choices)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ai_message"
        ordering = ["created_at", "id"]

    def __str__(self):
        return f"[{self.role}] {self.content[:40]}"


class GeneratedWorkoutPlan(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="generated_workout_plans",
    )
    title = models.CharField(max_length=180)
    input_parameters = models.JSONField(default=dict)
    plan_data = models.JSONField()
    model_name = models.CharField(max_length=80, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ai_generated_workout_plan"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.user.email})"


class GeneratedNutritionPlan(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="generated_nutrition_plans",
    )
    title = models.CharField(max_length=180)
    input_parameters = models.JSONField(default=dict)
    plan_data = models.JSONField()
    model_name = models.CharField(max_length=80, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ai_generated_nutrition_plan"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.user.email})"
