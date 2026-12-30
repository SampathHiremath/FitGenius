from unittest.mock import patch

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User

from .gemini_service import AIConfigurationError, AIQuotaError, AITimeoutError


class AIAssistantTests(APITestCase):
    def setUp(self):
        self.user1 = User.objects.create_user(
            email="u1@fitgenius.test", first_name="Maya", last_name="One",
            password="StrongPassword!123", role=User.Role.MEMBER,
        )
        self.user2 = User.objects.create_user(
            email="u2@fitgenius.test", first_name="Liam", last_name="Two",
            password="StrongPassword!123", role=User.Role.MEMBER,
        )

    @patch("ai_assistant.views.generate_chat_reply")
    def test_chat_persists_history_and_isolates_users(self, mock_reply):
        mock_reply.return_value = ("Start with 3 full-body days per week.", "gemini-2.5-flash")
        self.client.force_authenticate(user=self.user1)

        res = self.client.post(
            reverse("ai_assistant:chat"),
            {"message": "How should a beginner start lifting?"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        conv_id = res.data["conversation"]["id"]
        self.assertEqual(res.data["assistant_message"]["content"], "Start with 3 full-body days per week.")

        # User2 cannot view or delete User1's conversation
        self.client.force_authenticate(user=self.user2)
        denied = self.client.get(reverse("ai_assistant:conversation-detail", args=[conv_id]))
        self.assertEqual(denied.status_code, status.HTTP_404_NOT_FOUND)

    @patch("ai_assistant.views.generate_chat_reply", side_effect=AIConfigurationError("Missing key"))
    def test_missing_api_key_returns_503(self, _mock):
        self.client.force_authenticate(user=self.user1)
        res = self.client.post(reverse("ai_assistant:chat"), {"message": "Hi coach"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    @patch("ai_assistant.views.generate_workout_plan", side_effect=AIQuotaError())
    def test_quota_error_returns_429(self, _mock):
        self.client.force_authenticate(user=self.user1)
        res = self.client.post(
            reverse("ai_assistant:generate-workout"),
            {
                "age": 25, "fitness_goal": "muscle_gain", "experience_level": "beginner",
                "days_per_week": 3, "workout_duration_minutes": 45, "equipment": "Dumbbells",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    @patch("ai_assistant.views.generate_nutrition_plan", side_effect=AITimeoutError())
    def test_timeout_error_returns_504(self, _mock):
        self.client.force_authenticate(user=self.user1)
        res = self.client.post(
            reverse("ai_assistant:generate-nutrition"),
            {
                "fitness_goal": "weight_loss", "dietary_preference": "vegetarian",
                "activity_level": "moderately_active",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_504_GATEWAY_TIMEOUT)

    def test_save_and_list_ai_workout_plan(self):
        self.client.force_authenticate(user=self.user1)
        created = self.client.post(
            reverse("ai_assistant:saved-workout-list-create"),
            {
                "title": "3-Day Beginner Full Body",
                "input_parameters": {"days_per_week": 3},
                "plan_data": {"weekly_schedule": []},
                "model_name": "gemini-2.5-flash",
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        plan_id = created.data["id"]

        self.client.force_authenticate(user=self.user2)
        self.assertEqual(
            self.client.delete(reverse("ai_assistant:saved-workout-detail", args=[plan_id])).status_code,
            status.HTTP_404_NOT_FOUND,
        )
