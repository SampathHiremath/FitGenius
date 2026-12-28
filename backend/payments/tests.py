from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from members.models import MemberProfile
from memberships.models import MembershipPlan, MemberSubscription


class PaymentTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            email="admin@fitgenius.test",
            first_name="Admin",
            last_name="One",
            password="StrongPassword!123",
        )
        self.trainer_user = User.objects.create_user(
            email="trainer@fitgenius.test",
            first_name="Coach",
            last_name="One",
            password="StrongPassword!123",
            role=User.Role.TRAINER,
        )
        self.member_user = User.objects.create_user(
            email="member@fitgenius.test",
            first_name="Maya",
            last_name="One",
            password="StrongPassword!123",
            role=User.Role.MEMBER,
        )
        self.member = MemberProfile.objects.get(user=self.member_user)
        self.plan = MembershipPlan.objects.create(
            name="Monthly Basic", duration_type="monthly", duration_days=30, price="39.00"
        )
        self.pending_sub = MemberSubscription.objects.create(
            member=self.member, plan=self.plan, status="pending"
        )

    def test_record_payment_activates_pending_subscription_and_reports_revenue(self):
        self.client.force_authenticate(user=self.admin)
        res = self.client.post(
            reverse("payments:payment-list-create"),
            {
                "member": self.member.id,
                "subscription": self.pending_sub.id,
                "amount": "39.00",
                "payment_method": "upi",
                "status": "completed",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(res.data["receipt_number"].startswith("PAY-"))

        self.pending_sub.refresh_from_db()
        self.assertEqual(self.pending_sub.status, "active")

        summary = self.client.get(reverse("payments:revenue-summary"))
        self.assertEqual(summary.status_code, status.HTTP_200_OK)
        self.assertEqual(summary.data["monthly_revenue"], 39.0)
        self.assertEqual(summary.data["completed_count"], 1)

    def test_trainer_denied_and_member_only_sees_own_payments(self):
        self.client.force_authenticate(user=self.trainer_user)
        self.assertEqual(
            self.client.get(reverse("payments:payment-list-create")).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.client.force_authenticate(user=self.member_user)
        mine = self.client.get(reverse("payments:my-payments"))
        self.assertEqual(mine.status_code, status.HTTP_200_OK)
        self.assertEqual(mine.data["total_paid"], "0.00")
