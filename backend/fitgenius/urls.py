"""
Root URL configuration for FitGenius API.
Provides a versioned `/api/v1/` namespace and a health-check endpoint
that reports API and MySQL database connectivity status.
"""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.db import connection
from django.db.utils import OperationalError
from django.urls import include, path
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    """Verify API availability and live MySQL connection (without leaking secrets)."""
    db_status = "connected"
    db_engine = connection.vendor
    http_status = status.HTTP_200_OK

    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except OperationalError:
        db_status = "disconnected"
        http_status = status.HTTP_503_SERVICE_UNAVAILABLE

    return Response(
        {
            "service": "FitGenius API",
            "version": "1.0.0",
            "phase": "Phase 7 - Complete Platform",
            "status": "ok" if db_status == "connected" else "degraded",
            "database": {
                "engine": db_engine,
                "status": db_status,
            },
            "ai": {
                "provider": "Google Gemini",
                "configured": bool(settings.GEMINI_API_KEY),
            },
        },
        status=http_status,
    )


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", health_check, name="api-health-check"),
    path("api/v1/auth/", include("accounts.urls")),
    path("api/v1/trainers/", include("trainers.urls")),
    path("api/v1/members/", include("members.urls")),
    path("api/v1/memberships/", include("memberships.urls")),
    path("api/v1/payments/", include("payments.urls")),
    path("api/v1/attendance/", include("attendance.urls")),
    path("api/v1/workouts/", include("workouts.urls")),
    path("api/v1/ai/", include("ai_assistant.urls")),
    path("api/v1/analytics/", include("analytics.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
