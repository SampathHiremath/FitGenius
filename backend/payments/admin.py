from django.contrib import admin

from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ["receipt_number", "member", "amount", "payment_method", "status", "payment_date"]
    list_filter = ["status", "payment_method", "payment_date"]
    search_fields = ["receipt_number", "reference_number", "member__member_code", "member__user__email"]
