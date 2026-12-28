from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from members.models import MemberProfile
from trainers.models import TrainerProfile


class AttendanceTests(APITestCase):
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
        self.member1_user = User.objects.create_user(
            email="member1@fitgenius.test",
            first_name="Maya",
            last_name="One",
            password="StrongPassword!123",
            role=User.Role.MEMBER,
        )
        self.member2_user = User.objects.create_user(
            email="member2@fitgenius.test",
            first_name="Liam",
            last_name="Two",
            password="StrongPassword!123",
            role=User.Role.MEMBER,
        )
        self.trainer = TrainerProfile.objects.get(user=self.trainer_user)
        self.member1 = MemberProfile.objects.get(user=self.member1_user)
        self.member2 = MemberProfile.objects.get(user=self.member2_user)
        self.member1.assigned_trainer = self.trainer
        self.member1.save()

    def test_check_in_duplicate_prevention_and_check_out(self):
        self.client.force_authenticate(user=self.member1_user)

        first = self.client.post(reverse("attendance:check-in"), {}, format="json")
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)

        dup = self.client.post(reverse("attendance:check-in"), {}, format="json")
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)

        out = self.client.post(reverse("attendance:check-out"), {}, format="json")
        self.assertEqual(out.status_code, status.HTTP_200_OK)
        self.assertIsNotNone(out.data["attendance"]["check_out_time"])

        # Can check in again after checking out
        second = self.client.post(reverse("attendance:check-in"), {}, format="json")
        self.assertEqual(second.status_code, status.HTTP_201_CREATED)

    def test_trainer_only_sees_assigned_member_attendance_and_admin_report(self):
        self.client.force_authenticate(user=self.admin)
        self.client.post(reverse("attendance:check-in"), {"member_id": self.member1.id}, format="json")
        self.client.post(reverse("attendance:check-in"), {"member_id": self.member2.id}, format="json")

        self.client.force_authenticate(user=self.trainer_user)
        scoped = self.client.get(reverse("attendance:attendance-list"))
        self.assertEqual(scoped.status_code, status.HTTP_200_OK)
        member_ids = [r["member"] for r in scoped.data["results"]]
        self.assertEqual(member_ids, [self.member1.id])

        self.client.force_authenticate(user=self.admin)
        report = self.client.get(reverse("attendance:reports"))
        self.assertEqual(report.status_code, status.HTTP_200_OK)
        self.assertEqual(report.data["today_check_ins"], 2)
        self.assertEqual(report.data["currently_checked_in"], 2)
        self.assertEqual(len(report.data["daily_counts"]), 14)
