"""
Member attendance model with check-in / check-out timestamps and duration tracking.
Duplicate active check-ins are prevented transactionally in the check-in view.
"""
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from members.models import MemberProfile


class Attendance(models.Model):
    member = models.ForeignKey(
        MemberProfile,
        on_delete=models.CASCADE,
        related_name="attendance_records",
    )
    date = models.DateField(default=timezone.localdate, db_index=True)
    check_in_time = models.DateTimeField(default=timezone.now)
    check_out_time = models.DateTimeField(null=True, blank=True)
    notes = models.CharField(max_length=255, blank=True, default="")
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="recorded_attendance",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "attendance_record"
        ordering = ["-check_in_time"]

    def __str__(self):
        state = "Checked Out" if self.check_out_time else "Checked In"
        return f"{self.member.member_code} - {self.date} ({state})"

    def clean(self):
        if self.check_out_time and self.check_in_time and self.check_out_time < self.check_in_time:
            raise ValidationError("Check-out time cannot be earlier than check-in time.")

    @property
    def duration_minutes(self):
        if not self.check_out_time:
            return None
        delta = self.check_out_time - self.check_in_time
        return max(int(delta.total_seconds() // 60), 0)

    @property
    def is_active_session(self) -> bool:
        return self.check_out_time is None
