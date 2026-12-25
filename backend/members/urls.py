from django.urls import path

from .views import (
    AdminPeopleOverviewView,
    AssignTrainerView,
    MemberDetailView,
    MemberListCreateView,
    MemberMeView,
    MemberMyTrainerView,
)

app_name = "members"

urlpatterns = [
    path("overview/", AdminPeopleOverviewView.as_view(), name="overview"),
    path("me/", MemberMeView.as_view(), name="member-me"),
    path("my-trainer/", MemberMyTrainerView.as_view(), name="member-my-trainer"),
    path("", MemberListCreateView.as_view(), name="member-list-create"),
    path("<int:pk>/", MemberDetailView.as_view(), name="member-detail"),
    path("<int:pk>/assign-trainer/", AssignTrainerView.as_view(), name="assign-trainer"),
]
