"""
Health check endpoint for container orchestration and uptime monitoring.
Reports database and cache status without exposing sensitive configuration.
"""

from __future__ import annotations

from django.core.cache import cache
from django.db import connections
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckAPIView(APIView):
    """Liveness and readiness probe for DB and cache connectivity."""

    permission_classes = [AllowAny]
    throttle_classes = []

    def get(self, request):
        db_ok = False
        cache_ok = False

        try:
            with connections["default"].cursor() as cursor:
                cursor.execute("SELECT 1")
                db_ok = True
        except Exception:
            db_ok = False

        try:
            cache.set("healthcheck:ping", "ok", timeout=10)
            cache_ok = cache.get("healthcheck:ping") == "ok"
        except Exception:
            cache_ok = False

        healthy = db_ok and cache_ok
        return Response(
            {
                "status": "ok" if healthy else "degraded",
                "database": "up" if db_ok else "down",
                "cache": "up" if cache_ok else "down",
            },
            status=status.HTTP_200_OK if healthy else status.HTTP_503_SERVICE_UNAVAILABLE,
        )
