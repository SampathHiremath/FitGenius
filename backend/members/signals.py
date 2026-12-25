from django.conf import settings
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import MemberProfile


@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def ensure_member_profile(sender, instance, **kwargs):
    """Automatically create a MemberProfile row whenever a member user is saved."""
    if instance.role == "member":
        MemberProfile.objects.get_or_create(user=instance)
