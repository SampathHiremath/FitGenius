from django.urls import path

from .views import (
    AttendanceAnalyticsView,
    DashboardStatsView,
    MembershipAnalyticsView,
    RevenueAnalyticsView,
)

app_name = "analytics"

urlpatterns = [
    path("dashboard/", DashboardStatsView.as_view(), name="dashboard"),
    path("memberships/", MembershipAnalyticsView.as_view(), name="memberships"),
    path("attendance/", AttendanceAnalyticsView.as_view(), name="attendance"),
    path("revenue/", RevenueAnalyticsView.as_view(), name="revenue"),
]
