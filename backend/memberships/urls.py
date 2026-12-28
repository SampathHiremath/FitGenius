from django.urls import path

from .views import (
    MembershipPlanDetailView,
    MembershipPlanListCreateView,
    MyMembershipView,
    SubscriptionDetailView,
    SubscriptionListCreateView,
    SubscriptionRenewView,
)

app_name = "memberships"

urlpatterns = [
    path("plans/", MembershipPlanListCreateView.as_view(), name="plan-list-create"),
    path("plans/<int:pk>/", MembershipPlanDetailView.as_view(), name="plan-detail"),
    path("subscriptions/", SubscriptionListCreateView.as_view(), name="subscription-list-create"),
    path("subscriptions/<int:pk>/", SubscriptionDetailView.as_view(), name="subscription-detail"),
    path("subscriptions/<int:pk>/renew/", SubscriptionRenewView.as_view(), name="subscription-renew"),
    path("my-membership/", MyMembershipView.as_view(), name="my-membership"),
]
