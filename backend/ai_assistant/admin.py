from django.contrib import admin

from .models import (
    AIConversation,
    AIMessage,
    GeneratedNutritionPlan,
    GeneratedWorkoutPlan,
)


@admin.register(AIConversation)
class AIConversationAdmin(admin.ModelAdmin):
    list_display = ["title", "user", "created_at", "updated_at"]
    search_fields = ["title", "user__email"]


@admin.register(AIMessage)
class AIMessageAdmin(admin.ModelAdmin):
    list_display = ["conversation", "role", "created_at"]
    list_filter = ["role"]


@admin.register(GeneratedWorkoutPlan)
class GeneratedWorkoutPlanAdmin(admin.ModelAdmin):
    list_display = ["title", "user", "model_name", "created_at"]


@admin.register(GeneratedNutritionPlan)
class GeneratedNutritionPlanAdmin(admin.ModelAdmin):
    list_display = ["title", "user", "model_name", "created_at"]
