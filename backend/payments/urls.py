from django.urls import path

from .views import (
    MyPaymentsView,
    PaymentDetailView,
    PaymentListCreateView,
    RevenueSummaryView,
)

app_name = "payments"

urlpatterns = [
    path("my-payments/", MyPaymentsView.as_view(), name="my-payments"),
    path("revenue-summary/", RevenueSummaryView.as_view(), name="revenue-summary"),
    path("", PaymentListCreateView.as_view(), name="payment-list-create"),
    path("<int:pk>/", PaymentDetailView.as_view(), name="payment-detail"),
]
