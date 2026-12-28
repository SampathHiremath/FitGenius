from django.urls import path

from .views import (
    AttendanceListView,
    AttendanceReportsView,
    CheckInView,
    CheckOutView,
    MyAttendanceView,
)

app_name = "attendance"

urlpatterns = [
    path("", AttendanceListView.as_view(), name="attendance-list"),
    path("check-in/", CheckInView.as_view(), name="check-in"),
    path("check-out/", CheckOutView.as_view(), name="check-out"),
    path("my-attendance/", MyAttendanceView.as_view(), name="my-attendance"),
    path("reports/", AttendanceReportsView.as_view(), name="reports"),
]
