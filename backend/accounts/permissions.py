"""
Reusable role-based and object-level DRF permission classes for FitGenius.
"""
from rest_framework.permissions import BasePermission

from .models import User


class IsAdmin(BasePermission):
    """Allow access only to authenticated Admin users."""

    message = "Admin access is required for this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.ADMIN
        )


class IsTrainer(BasePermission):
    """Allow access only to authenticated Trainer users."""

    message = "Trainer access is required for this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.TRAINER
        )


class IsMember(BasePermission):
    """Allow access only to authenticated Gym Member users."""

    message = "Member access is required for this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.MEMBER
        )


class IsAdminOrTrainer(BasePermission):
    """Allow access to authenticated Admins and Trainers."""

    message = "Admin or Trainer access is required for this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in (User.Role.ADMIN, User.Role.TRAINER)
        )


class IsOwnerOrAdmin(BasePermission):
    """
    Object-level permission allowing owners or Admins to access/modify a record.
    Works for User instances or models exposing a `.user` foreign key.
    """

    message = "You do not have permission to access this resource."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if request.user.role == User.Role.ADMIN:
            return True
        if isinstance(obj, User):
            return obj.pk == request.user.pk
        return getattr(obj, "user_id", None) == request.user.pk
