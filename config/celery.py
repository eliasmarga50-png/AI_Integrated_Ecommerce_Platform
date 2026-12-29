"""
Celery application configuration for background tasks (AI embeddings, notifications, reports).
Gracefully no-ops if celery is not installed in minimal local environments.
"""

from __future__ import annotations

import os

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

try:
    from celery import Celery

    app = Celery("ai_ecommerce")
    app.config_from_object("django.conf:settings", namespace="CELERY")
    app.autodiscover_tasks()
except ImportError:
    app = None
