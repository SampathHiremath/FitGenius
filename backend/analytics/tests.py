from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from attendance.models import Attendance
from members.models import MemberProfile
from memberships.models import MembershipPlan, MemberSubscription
from payments.models import Payment


class AnalyticsTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            email="admin@fitgenius.test", first_name="Admin", last_name="One",
            password="StrongPassword!123",
        )
        self.member_user = User.objects.create_user(
            email="member@fitgenius.test", first_name="Maya", last_name="One",
            password="StrongPassword!123", role=User.Role.MEMBER,
        )
        self.member = MemberProfile.objects.get(user=self.member_user)
        plan = MembershipPlan.objects.create(name="Pro Monthly", duration_type="monthly", duration_days=30, price="50.00")
        sub = MemberSubscription.objects.create(member=self.member, plan=plan, status="active")
        Payment.objects.create(member=self.member, subscription=sub, amount="50.00", payment_method="upi", status="completed")
        Attendance.objects.create(member=self.member)

    def test_admin_analytics_endpoints_and_member_denied(self):
        self.client.force_authenticate(user=self.member_user)
        self.assertEqual(
            self.client.get(reverse("analytics:dashboard")).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.client.force_authenticate(user=self.admin)
        dash = self.client.get(reverse("analytics:dashboard"))
        self.assertEqual(dash.status_code, status.HTTP_200_OK)
        self.assertEqual(dash.data["total_members"], 1)
        self.assertEqual(dash.data["active_memberships"], 1)
        self.assertEqual(dash.data["monthly_revenue"], 50.0)
        self.assertEqual(dash.data["today_check_ins"], 1)

        mem = self.client.get(reverse("analytics:memberships"))
        self.assertEqual(mem.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mem.data["by_status"]), 1)

        att = self.client.get(reverse("analytics:attendance"))
        self.assertEqual(att.status_code, status.HTTP_200_OK)
        self.assertEqual(len(att.data["daily_trend"]), 14)

        rev = self.client.get(reverse("analytics:revenue"))
        self.assertEqual(rev.status_code, status.HTTP_200_OK)
        self.assertEqual(len(rev.data["by_method"]), 1)
