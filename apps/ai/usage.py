"""AI usage limits, cost monitoring, and conversation privacy policy."""

from datetime import timedelta
from decimal import Decimal
from django.conf import settings
from django.utils import timezone

from apps.ai.models import AIUsageLog

DEFAULT_DAILY_AI_LIMIT = 60
ESTIMATED_USD_PER_1K_TOKENS = Decimal("0.000150")


class AIUsageLimitExceeded(RuntimeError):
    """Raised when a user exceeds their daily AI request quota."""


def check_usage_limit(user, daily_limit: int | None = None) -> None:
    """Enforce per-user daily AI request quota."""
    if user is None or not getattr(user, "is_authenticated", False):
        return
    limit = daily_limit or getattr(settings, "AI_DAILY_REQUEST_LIMIT", DEFAULT_DAILY_AI_LIMIT)
    since = timezone.now() - timedelta(hours=24)
    recent_count = AIUsageLog.objects.filter(user=user, created_at__gte=since).count()
    if recent_count >= limit:
        raise AIUsageLimitExceeded(
            "Daily AI request limit reached. Please try again later."
        )


def estimate_cost_usd(tokens_used: int) -> Decimal:
    """Estimate token cost in USD using conservative flash-lite pricing."""
    return (Decimal(max(0, tokens_used)) / Decimal("1000") * ESTIMATED_USD_PER_1K_TOKENS).quantize(
        Decimal("0.000001")
    )


def record_ai_usage(
    *,
    user=None,
    feature: str,
    provider: str = "gemini",
    tokens_used: int = 0,
    latency_ms: float = 0.0,
    succeeded: bool = True,
) -> AIUsageLog:
    """Persist an AI usage & cost monitoring record."""
    safe_user = user if (user is not None and getattr(user, "is_authenticated", False)) else None
    provider_label = provider if isinstance(provider, str) else "custom"
    return AIUsageLog.objects.create(
        user=safe_user,
        feature=str(feature)[:64],
        provider=provider_label[:64],
        tokens_used=max(0, int(tokens_used)),
        estimated_cost_usd=estimate_cost_usd(tokens_used),
        latency_ms=max(0.0, float(latency_ms)),
        succeeded=succeeded,
    )
