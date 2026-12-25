from django.db.models import Count
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdmin, IsTrainer

from .models import TrainerProfile
from .serializers import (
    TrainerCreateSerializer,
    TrainerProfileSerializer,
    TrainerSelfUpdateSerializer,
    TrainerUpdateSerializer,
)


def _trainer_queryset():
    return (
        TrainerProfile.objects.select_related("user")
        .annotate(assigned_members_count=Count("assigned_members"))
        .order_by("-created_at")
    )


class TrainerListCreateView(generics.ListCreateAPIView):
    """
    GET /api/v1/trainers/ — Admin lists all trainers (filterable & searchable).
    POST /api/v1/trainers/ — Admin creates a new Trainer account + profile.
    """

    permission_classes = [IsAdmin]
    filterset_fields = ["is_available"]
    search_fields = [
        "user__first_name",
        "user__last_name",
        "user__email",
        "specialization",
        "certification",
    ]
    ordering_fields = ["created_at", "experience_years", "assigned_members_count"]

    def get_queryset(self):
        return _trainer_queryset()

    def get_serializer_class(self):
        if self.request.method == "POST":
            return TrainerCreateSerializer
        return TrainerProfileSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = serializer.save()
        annotated = _trainer_queryset().get(pk=profile.pk)
        return Response(
            TrainerProfileSerializer(annotated, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class TrainerDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET/PUT/PATCH/DELETE /api/v1/trainers/<id>/ — Admin manages a Trainer.
    Deleting removes the underlying User account and unassigns their members.
    """

    permission_classes = [IsAdmin]

    def get_queryset(self):
        return _trainer_queryset()

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return TrainerUpdateSerializer
        return TrainerProfileSerializer

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        refreshed = _trainer_queryset().get(pk=instance.pk)
        return Response(
            TrainerProfileSerializer(refreshed, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

    def perform_destroy(self, instance):
        # Deleting the User cascades TrainerProfile and SET_NULLs MemberProfile.assigned_trainer
        instance.user.delete()


class TrainerMeView(APIView):
    """
    GET/PATCH /api/v1/trainers/me/ — Logged-in Trainer views or updates own profile.
    """

    permission_classes = [IsTrainer]

    def _get_profile(self, user):
        profile, _ = TrainerProfile.objects.get_or_create(user=user)
        return _trainer_queryset().get(pk=profile.pk)

    def get(self, request):
        profile = self._get_profile(request.user)
        return Response(
            TrainerProfileSerializer(profile, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        profile = self._get_profile(request.user)
        serializer = TrainerSelfUpdateSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        refreshed = _trainer_queryset().get(pk=profile.pk)
        return Response(
            TrainerProfileSerializer(refreshed, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )
