from django.contrib import admin

from .models import MemberProfile


@admin.register(MemberProfile)
class MemberProfileAdmin(admin.ModelAdmin):
    list_display = ["member_code", "user", "fitness_goal", "experience_level", "assigned_trainer", "joined_date"]
    list_filter = ["fitness_goal", "experience_level"]
    search_fields = ["member_code", "user__email", "user__first_name", "user__last_name"]
