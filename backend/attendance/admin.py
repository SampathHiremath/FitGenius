from django.contrib import admin

from .models import Attendance


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = ["member", "date", "check_in_time", "check_out_time"]
    list_filter = ["date"]
    search_fields = ["member__member_code", "member__user__email"]
