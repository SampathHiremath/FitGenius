from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from members.models import MemberProfile
from trainers.models import TrainerProfile


class WorkoutTests(APITestCase):
    def setUp(self):
        self.trainer1_user = User.objects.create_user(
            email="t1@fitgenius.test", first_name="Coach", last_name="One",
            password="StrongPassword!123", role=User.Role.TRAINER,
        )
        self.trainer2_user = User.objects.create_user(
            email="t2@fitgenius.test", first_name="Coach", last_name="Two",
            password="StrongPassword!123", role=User.Role.TRAINER,
        )
        self.member1_user = User.objects.create_user(
            email="m1@fitgenius.test", first_name="Maya", last_name="One",
            password="StrongPassword!123", role=User.Role.MEMBER,
        )
        self.member2_user = User.objects.create_user(
            email="m2@fitgenius.test", first_name="Liam", last_name="Two",
            password="StrongPassword!123", role=User.Role.MEMBER,
        )
        self.trainer1 = TrainerProfile.objects.get(user=self.trainer1_user)
        self.trainer2 = TrainerProfile.objects.get(user=self.trainer2_user)
        self.member1 = MemberProfile.objects.get(user=self.member1_user)
        self.member2 = MemberProfile.objects.get(user=self.member2_user)
        self.member1.assigned_trainer = self.trainer1
        self.member1.save()
        self.member2.assigned_trainer = self.trainer2
        self.member2.save()

    def test_trainer_plan_exercise_schedule_and_scoping(self):
        self.client.force_authenticate(user=self.trainer1_user)

        # Cannot assign plan to another trainer's member
        bad = self.client.post(
            reverse("workouts:plan-list-create"),
            {"title": "Nope", "assigned_member": self.member2.id},
            format="json",
        )
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)

        # Create plan for assigned member
        plan_res = self.client.post(
            reverse("workouts:plan-list-create"),
            {"title": "Hypertrophy PPL", "goal": "muscle_gain", "difficulty": "intermediate", "assigned_member": self.member1.id},
            format="json",
        )
        self.assertEqual(plan_res.status_code, status.HTTP_201_CREATED)
        plan_id = plan_res.data["id"]

        # Add exercise & schedule
        ex = self.client.post(
            reverse("workouts:exercise-create", args=[plan_id]),
            {"name": "Barbell Squat", "target_muscle_group": "Legs", "sets": 4, "reps": "6-8", "rest_seconds": 120},
            format="json",
        )
        self.assertEqual(ex.status_code, status.HTTP_201_CREATED)

        sch = self.client.post(
            reverse("workouts:schedule-create", args=[plan_id]),
            {"day_of_week": "monday", "session_title": "Lower Power", "duration_minutes": 60},
            format="json",
        )
        self.assertEqual(sch.status_code, status.HTTP_201_CREATED)

        # Member1 can view assigned plan; Member2 cannot
        self.client.force_authenticate(user=self.member1_user)
        m1_plans = self.client.get(reverse("workouts:plan-list-create"))
        self.assertEqual(len(m1_plans.data["results"]), 1)
        self.assertEqual(len(m1_plans.data["results"][0]["exercises"]), 1)

        self.client.force_authenticate(user=self.member2_user)
        denied = self.client.get(reverse("workouts:plan-detail", args=[plan_id]))
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

    def test_member_progress_logging_updates_weight_and_summary(self):
        self.client.force_authenticate(user=self.member1_user)
        self.client.post(
            reverse("workouts:progress-list-create"),
            {"workout_date": "2026-12-01", "completed": True, "body_weight_kg": "80.00", "duration_minutes": 50},
            format="json",
        )
        self.client.post(
            reverse("workouts:progress-list-create"),
            {"workout_date": "2026-12-10", "completed": True, "body_weight_kg": "78.50", "duration_minutes": 55},
            format="json",
        )
        self.member1.refresh_from_db()
        self.assertEqual(str(self.member1.current_weight_kg), "78.50")

        summary = self.client.get(reverse("workouts:progress-summary"))
        self.assertEqual(summary.status_code, status.HTTP_200_OK)
        self.assertEqual(summary.data["total_workouts_completed"], 2)
        self.assertEqual(summary.data["weight_change_kg"], -1.5)
        self.assertEqual(len(summary.data["weight_trend"]), 2)
