from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdmin, IsAdminOrTrainer, IsMember
from trainers.models import TrainerProfile
from trainers.serializers import TrainerPublicSerializer

from .models import MemberProfile
from .serializers import (
    AssignTrainerSerializer,
    MemberAdminUpdateSerializer,
    MemberCreateSerializer,
    MemberProfileSerializer,
    MemberSelfUpdateSerializer,
    MemberTrainerNotesSerializer,
)


def _member_queryset():
    return MemberProfile.objects.select_related(
        "user", "assigned_trainer", "assigned_trainer__user"
    ).order_by("-created_at")


class MemberListCreateView(generics.ListCreateAPIView):
    """
    GET /api/v1/members/ — Admin sees all members; Trainer sees ONLY assigned members.
    POST /api/v1/members/ — Admin only: creates Member User + MemberProfile.
    """

    filterset_fields = ["fitness_goal", "experience_level", "assigned_trainer", "user__is_active"]
    search_fields = [
        "member_code",
        "user__first_name",
        "user__last_name",
        "user__email",
        "user__phone",
    ]
    ordering_fields = ["created_at", "joined_date", "current_weight_kg"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdmin()]
        return [IsAdminOrTrainer()]

    def get_queryset(self):
        qs = _member_queryset()
        user = self.request.user
        if user.role == User.Role.ADMIN:
            return qs
        if user.role == User.Role.TRAINER:
            return qs.filter(assigned_trainer__user=user)
        return qs.none()

    def get_serializer_class(self):
        if self.request.method == "POST":
            return MemberCreateSerializer
        return MemberProfileSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = serializer.save()
        refreshed = _member_queryset().get(pk=profile.pk)
        return Response(
            MemberProfileSerializer(refreshed, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class MemberDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET /api/v1/members/<id>/ — Admin (any) or assigned Trainer only.
    PUT/PATCH /api/v1/members/<id>/ — Admin (full) or assigned Trainer (trainer_notes only).
    DELETE /api/v1/members/<id>/ — Admin only (deletes linked User).
    """

    def get_permissions(self):
        if self.request.method == "DELETE":
            return [IsAdmin()]
        return [IsAdminOrTrainer()]

    def get_queryset(self):
        return _member_queryset()

    def _assert_can_access(self, user, member):
        if user.role == User.Role.ADMIN:
            return
        if user.role == User.Role.TRAINER:
            if member.assigned_trainer and member.assigned_trainer.user_id == user.id:
                return
        raise PermissionDenied("You can only access members assigned to you.")

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        self._assert_can_access(request.user, instance)
        return Response(
            MemberProfileSerializer(instance, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        self._assert_can_access(request.user, instance)

        if request.user.role == User.Role.ADMIN:
            serializer = MemberAdminUpdateSerializer(instance, data=request.data, partial=partial)
        else:
            serializer = MemberTrainerNotesSerializer(instance, data=request.data, partial=True)

        serializer.is_valid(raise_exception=True)
        serializer.save()
        refreshed = _member_queryset().get(pk=instance.pk)
        return Response(
            MemberProfileSerializer(refreshed, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

    def perform_destroy(self, instance):
        instance.user.delete()


class AssignTrainerView(APIView):
    """POST /api/v1/members/<id>/assign-trainer/ — Admin assigns or unassigns a trainer."""

    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            member = _member_queryset().get(pk=pk)
        except MemberProfile.DoesNotExist:
            return Response({"detail": "Member not found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = AssignTrainerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        trainer_id = serializer.validated_data["trainer_id"]

        member.assigned_trainer_id = trainer_id
        member.save(update_fields=["assigned_trainer", "updated_at"])

        refreshed = _member_queryset().get(pk=member.pk)
        action = "assigned" if trainer_id else "unassigned"
        return Response(
            {
                "message": f"Trainer {action} successfully.",
                "member": MemberProfileSerializer(refreshed, context={"request": request}).data,
            },
            status=status.HTTP_200_OK,
        )


class MemberMeView(APIView):
    """GET/PATCH /api/v1/members/me/ — Logged-in Member manages own fitness profile."""

    permission_classes = [IsMember]

    def _get_profile(self, user):
        profile, _ = MemberProfile.objects.get_or_create(user=user)
        return _member_queryset().get(pk=profile.pk)

    def get(self, request):
        profile = self._get_profile(request.user)
        return Response(
            MemberProfileSerializer(profile, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        profile = self._get_profile(request.user)
        serializer = MemberSelfUpdateSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        refreshed = _member_queryset().get(pk=profile.pk)
        return Response(
            MemberProfileSerializer(refreshed, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )


class MemberMyTrainerView(APIView):
    """GET /api/v1/members/my-trainer/ — Logged-in Member views assigned trainer."""

    permission_classes = [IsMember]

    def get(self, request):
        profile, _ = MemberProfile.objects.select_related(
            "assigned_trainer", "assigned_trainer__user"
        ).get_or_create(user=request.user)
        if not profile.assigned_trainer:
            return Response({"trainer": None}, status=status.HTTP_200_OK)
        return Response(
            {
                "trainer": TrainerPublicSerializer(
                    profile.assigned_trainer, context={"request": request}
                ).data
            },
            status=status.HTTP_200_OK,
        )


class AdminPeopleOverviewView(APIView):
    """
    GET /api/v1/members/overview/ — Live Phase 3 directory metrics for Admin Dashboard.
    """

    permission_classes = [IsAdmin]

    def get(self, request):
        total_members = MemberProfile.objects.count()
        active_members = MemberProfile.objects.filter(user__is_active=True).count()
        unassigned_members = MemberProfile.objects.filter(assigned_trainer__isnull=True).count()
        total_trainers = TrainerProfile.objects.count()
        available_trainers = TrainerProfile.objects.filter(is_available=True).count()
        recent_members = _member_queryset()[:5]

        return Response(
            {
                "total_members": total_members,
                "active_members": active_members,
                "unassigned_members": unassigned_members,
                "total_trainers": total_trainers,
                "available_trainers": available_trainers,
                "recent_members": MemberProfileSerializer(
                    recent_members, many=True, context={"request": request}
                ).data,
            },
            status=status.HTTP_200_OK,
        )
