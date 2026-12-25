from django.conf import settings
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import TrainerProfile


@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def ensure_trainer_profile(sender, instance, **kwargs):
    """Automatically create a TrainerProfile row whenever a trainer user is saved."""
    if instance.role == "trainer":
        TrainerProfile.objects.get_or_create(user=instance)
