from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from members.models import MemberProfile

from .models import MembershipPlan, MemberSubscription


class MembershipTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            email="admin@fitgenius.test",
            first_name="Admin",
            last_name="One",
            password="StrongPassword!123",
        )
        self.member_user = User.objects.create_user(
            email="member@fitgenius.test",
            first_name="Maya",
            last_name="One",
            password="StrongPassword!123",
            role=User.Role.MEMBER,
        )
        self.member = MemberProfile.objects.get(user=self.member_user)

    def test_plan_creation_and_role_restrictions(self):
        self.client.force_authenticate(user=self.member_user)
        denied = self.client.post(
            reverse("memberships:plan-list-create"),
            {"name": "Gold", "duration_type": "monthly", "price": "49.99"},
            format="json",
        )
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        created = self.client.post(
            reverse("memberships:plan-list-create"),
            {"name": "Gold Monthly", "duration_type": "monthly", "price": "49.99", "features": ["Gym Access"]},
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(created.data["duration_days"], 30)

    def test_subscription_expiry_and_renewal(self):
        plan = MembershipPlan.objects.create(
            name="Quarterly Pro", duration_type="quarterly", duration_days=90, price="129.00"
        )
        self.client.force_authenticate(user=self.admin)

        sub_res = self.client.post(
            reverse("memberships:subscription-list-create"),
            {"member": self.member.id, "plan": plan.id, "status": "active"},
            format="json",
        )
        self.assertEqual(sub_res.status_code, status.HTTP_201_CREATED)
        sub_id = sub_res.data["id"]
        self.assertEqual(sub_res.data["status"], "active")

        renew_res = self.client.post(
            reverse("memberships:subscription-renew", args=[sub_id]),
            {"status": "active"},
            format="json",
        )
        self.assertEqual(renew_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(renew_res.data["subscription"]["member"], self.member.id)

        # Past end_date automatically syncs to expired on read
        expired_sub = MemberSubscription.objects.create(
            member=self.member,
            plan=plan,
            start_date=timezone.localdate() - timedelta(days=100),
            end_date=timezone.localdate() - timedelta(days=10),
            status="active",
        )
        expired_sub.refresh_from_db()
        self.assertEqual(expired_sub.status, "expired")

        self.client.force_authenticate(user=self.member_user)
        mine = self.client.get(reverse("memberships:my-membership"))
        self.assertEqual(mine.status_code, status.HTTP_200_OK)
        self.assertEqual(mine.data["current_subscription"]["status"], "active")
