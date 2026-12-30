from django.db.models import Count
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .gemini_service import (
    MEDICAL_DISCLAIMER,
    AIServiceError,
    generate_chat_reply,
    generate_nutrition_plan,
    generate_workout_plan,
)
from .models import (
    AIConversation,
    AIMessage,
    GeneratedNutritionPlan,
    GeneratedWorkoutPlan,
)
from .serializers import (
    AIConversationDetailSerializer,
    AIConversationSummarySerializer,
    AIMessageSerializer,
    ChatRequestSerializer,
    GeneratedNutritionPlanSerializer,
    GeneratedWorkoutPlanSerializer,
    NutritionGeneratorInputSerializer,
    WorkoutGeneratorInputSerializer,
)


class AIChatView(APIView):
    """POST /api/v1/ai/chat/ — Send a message to Gemini & persist history in MySQL."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChatRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message_text = serializer.validated_data["message"]
        conversation_id = serializer.validated_data.get("conversation_id")

        if conversation_id:
            conversation = AIConversation.objects.filter(
                pk=conversation_id, user=request.user
            ).first()
            if not conversation:
                return Response(
                    {"detail": "Conversation not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )
        else:
            title = message_text[:60] + ("..." if len(message_text) > 60 else "")
            conversation = AIConversation.objects.create(user=request.user, title=title)

        history = list(
            conversation.messages.order_by("created_at", "id").values("role", "content")
        )

        try:
            reply_text, model_name = generate_chat_reply(history, message_text)
        except AIServiceError as exc:
            return Response({"detail": exc.message}, status=exc.status_code)

        user_msg = AIMessage.objects.create(
            conversation=conversation, role=AIMessage.Role.USER, content=message_text
        )
        assistant_msg = AIMessage.objects.create(
            conversation=conversation, role=AIMessage.Role.ASSISTANT, content=reply_text
        )
        conversation.save(update_fields=["updated_at"])

        return Response(
            {
                "conversation": AIConversationSummarySerializer(conversation).data,
                "user_message": AIMessageSerializer(user_msg).data,
                "assistant_message": AIMessageSerializer(assistant_msg).data,
                "model_name": model_name,
                "disclaimer": MEDICAL_DISCLAIMER,
            },
            status=status.HTTP_200_OK,
        )


class ConversationListView(generics.ListAPIView):
    serializer_class = AIConversationSummarySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            AIConversation.objects.filter(user=self.request.user)
            .annotate(message_count=Count("messages"))
            .order_by("-updated_at")
        )


class ConversationDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = AIConversationDetailSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return AIConversation.objects.filter(user=self.request.user).prefetch_related("messages")


class GenerateWorkoutView(APIView):
    """POST /api/v1/ai/generate-workout/ — Generate structured workout plan via Gemini."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = WorkoutGeneratorInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        params = serializer.validated_data

        try:
            plan_data, model_name = generate_workout_plan(params)
        except AIServiceError as exc:
            return Response({"detail": exc.message}, status=exc.status_code)

        return Response(
            {
                "title": plan_data.get("title", "AI Workout Plan"),
                "input_parameters": params,
                "plan_data": plan_data,
                "model_name": model_name,
                "disclaimer": MEDICAL_DISCLAIMER,
            },
            status=status.HTTP_200_OK,
        )


class GenerateNutritionView(APIView):
    """POST /api/v1/ai/generate-nutrition/ — Generate meal suggestions via Gemini."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = NutritionGeneratorInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        params = serializer.validated_data

        try:
            plan_data, model_name = generate_nutrition_plan(params)
        except AIServiceError as exc:
            return Response({"detail": exc.message}, status=exc.status_code)

        return Response(
            {
                "title": plan_data.get("title", "AI Nutrition Guide"),
                "input_parameters": params,
                "plan_data": plan_data,
                "model_name": model_name,
                "disclaimer": MEDICAL_DISCLAIMER,
            },
            status=status.HTTP_200_OK,
        )


class SavedWorkoutListCreateView(generics.ListCreateAPIView):
    serializer_class = GeneratedWorkoutPlanSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return GeneratedWorkoutPlan.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SavedWorkoutDeleteView(generics.RetrieveDestroyAPIView):
    serializer_class = GeneratedWorkoutPlanSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return GeneratedWorkoutPlan.objects.filter(user=self.request.user)


class SavedNutritionListCreateView(generics.ListCreateAPIView):
    serializer_class = GeneratedNutritionPlanSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return GeneratedNutritionPlan.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SavedNutritionDeleteView(generics.RetrieveDestroyAPIView):
    serializer_class = GeneratedNutritionPlanSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return GeneratedNutritionPlan.objects.filter(user=self.request.user)
