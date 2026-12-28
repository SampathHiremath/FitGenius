from django.contrib import admin

from .models import MembershipPlan, MemberSubscription


@admin.register(MembershipPlan)
class MembershipPlanAdmin(admin.ModelAdmin):
    list_display = ["name", "duration_type", "duration_days", "price", "is_active"]
    list_filter = ["duration_type", "is_active"]
    search_fields = ["name"]


@admin.register(MemberSubscription)
class MemberSubscriptionAdmin(admin.ModelAdmin):
    list_display = ["member", "plan", "start_date", "end_date", "status"]
    list_filter = ["status", "plan"]
    search_fields = ["member__member_code", "member__user__email"]
