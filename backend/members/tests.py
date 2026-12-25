"""
Phase 3 automated tests covering Admin trainer/member CRUD, auto-profile signals,
trainer-member assignment, strict object-level Trainer scoping, and Member self-service.
"""
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from trainers.models import TrainerProfile

from .models import MemberProfile


class MemberAndTrainerManagementTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            email="admin@fitgenius.test",
            first_name="Admin",
            last_name="One",
            password="StrongPassword!123",
        )
        self.trainer1_user = User.objects.create_user(
            email="trainer1@fitgenius.test",
            first_name="Coach",
            last_name="Alpha",
            password="StrongPassword!123",
            role=User.Role.TRAINER,
        )
        self.trainer2_user = User.objects.create_user(
            email="trainer2@fitgenius.test",
            first_name="Coach",
            last_name="Beta",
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

        # Profiles created automatically via post_save signals
        self.trainer1 = TrainerProfile.objects.get(user=self.trainer1_user)
        self.trainer2 = TrainerProfile.objects.get(user=self.trainer2_user)
        self.member1 = MemberProfile.objects.get(user=self.member1_user)
        self.member2 = MemberProfile.objects.get(user=self.member2_user)

        self.member1.assigned_trainer = self.trainer1
        self.member1.save()
        self.member2.assigned_trainer = self.trainer2
        self.member2.save()

    def _auth(self, user):
        self.client.force_authenticate(user=user)

    def test_auto_profile_signals_and_member_code(self):
        self.assertTrue(self.member1.member_code.startswith("FG-"))
        self.assertNotEqual(self.member1.member_code, self.member2.member_code)
        self.assertIsNotNone(self.trainer1.pk)

    def test_admin_can_create_update_and_delete_trainer(self):
        self._auth(self.admin)
        create_res = self.client.post(
            reverse("trainers:trainer-list-create"),
            {
                "email": "newcoach@fitgenius.test",
                "first_name": "Noah",
                "last_name": "Coach",
                "password": "ValidPassword!99",
                "specialization": "Strength & Conditioning",
                "experience_years": 6,
                "hourly_rate": "75.00",
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        trainer_id = create_res.data["id"]

        patch_res = self.client.patch(
            reverse("trainers:trainer-detail", args=[trainer_id]),
            {"specialization": "Olympic Lifting", "is_available": False},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["specialization"], "Olympic Lifting")
        self.assertFalse(patch_res.data["is_available"])

        del_res = self.client.delete(reverse("trainers:trainer-detail", args=[trainer_id]))
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(User.objects.filter(email="newcoach@fitgenius.test").exists())

    def test_non_admin_cannot_manage_trainers(self):
        self._auth(self.member1_user)
        res = self.client.get(reverse("trainers:trainer-list-create"))
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

        self._auth(self.trainer1_user)
        res_create = self.client.post(reverse("trainers:trainer-list-create"), {}, format="json")
        self.assertEqual(res_create.status_code, status.HTTP_403_FORBIDDEN)

        # Trainer CAN view/update own profile
        me = self.client.patch(
            reverse("trainers:trainer-me"),
            {"specialization": "Mobility & Rehab"},
            format="json",
        )
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data["specialization"], "Mobility & Rehab")

    def test_admin_can_create_assign_and_delete_member(self):
        self._auth(self.admin)
        created = self.client.post(
            reverse("members:member-list-create"),
            {
                "email": "rookie@fitgenius.test",
                "first_name": "Rookie",
                "last_name": "Liftr",
                "password": "ValidPassword!99",
                "fitness_goal": "muscle_gain",
                "experience_level": "beginner",
                "height_cm": "180.00",
                "current_weight_kg": "72.00",
                "assigned_trainer_id": self.trainer1.id,
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(created.data["bmi"], 22.2)
        member_id = created.data["id"]

        # Reassign to trainer2
        assign = self.client.post(
            reverse("members:assign-trainer", args=[member_id]),
            {"trainer_id": self.trainer2.id},
            format="json",
        )
        self.assertEqual(assign.status_code, status.HTTP_200_OK)
        self.assertEqual(assign.data["member"]["assigned_trainer"], self.trainer2.id)

        # Unassign
        unassign = self.client.post(
            reverse("members:assign-trainer", args=[member_id]),
            {"trainer_id": None},
            format="json",
        )
        self.assertEqual(unassign.status_code, status.HTTP_200_OK)
        self.assertIsNone(unassign.data["member"]["assigned_trainer"])

        # Delete
        deleted = self.client.delete(reverse("members:member-detail", args=[member_id]))
        self.assertEqual(deleted.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(User.objects.filter(email="rookie@fitgenius.test").exists())

    def test_trainer_only_sees_and_notes_assigned_members(self):
        self._auth(self.trainer1_user)

        # List returns ONLY member1, NOT member2
        lst = self.client.get(reverse("members:member-list-create"))
        self.assertEqual(lst.status_code, status.HTTP_200_OK)
        ids = [m["id"] for m in lst.data["results"]]
        self.assertEqual(ids, [self.member1.id])

        # Accessing member2 detail is denied
        denied = self.client.get(reverse("members:member-detail", args=[self.member2.id]))
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

        # Updating trainer_notes on assigned member works, but changing assigned_trainer is ignored
        note_res = self.client.patch(
            reverse("members:member-detail", args=[self.member1.id]),
            {"trainer_notes": "Great squat depth today!", "assigned_trainer_id": self.trainer2.id},
            format="json",
        )
        self.assertEqual(note_res.status_code, status.HTTP_200_OK)
        self.assertEqual(note_res.data["trainer_notes"], "Great squat depth today!")
        self.assertEqual(note_res.data["assigned_trainer"], self.trainer1.id)

        # Trainer cannot delete members
        del_res = self.client.delete(reverse("members:member-detail", args=[self.member1.id]))
        self.assertEqual(del_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_member_self_service_and_restrictions(self):
        self._auth(self.member1_user)

        # Cannot list all members
        self.assertEqual(
            self.client.get(reverse("members:member-list-create")).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Can update own fitness profile, cannot hijack trainer assignment or trainer_notes
        upd = self.client.patch(
            reverse("members:member-me"),
            {
                "fitness_goal": "strength",
                "current_weight_kg": "75.00",
                "assigned_trainer": self.trainer2.id,
                "trainer_notes": "I gave myself an A+",
            },
            format="json",
        )
        self.assertEqual(upd.status_code, status.HTTP_200_OK)
        self.assertEqual(upd.data["fitness_goal"], "strength")
        self.assertEqual(upd.data["assigned_trainer"], self.trainer1.id)
        self.assertEqual(upd.data["trainer_notes"], "")

        # Can view own assigned trainer
        tr = self.client.get(reverse("members:member-my-trainer"))
        self.assertEqual(tr.status_code, status.HTTP_200_OK)
        self.assertEqual(tr.data["trainer"]["email"], "trainer1@fitgenius.test")

    def test_admin_overview_counts(self):
        self._auth(self.admin)
        res = self.client.get(reverse("members:overview"))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["total_members"], 2)
        self.assertEqual(res.data["total_trainers"], 2)
        self.assertEqual(res.data["unassigned_members"], 0)
        self.assertEqual(len(res.data["recent_members"]), 2)
