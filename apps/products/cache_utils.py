"""
Cache utilities for high-traffic product catalog and category queries.
"""

from __future__ import annotations

from typing import Callable, TypeVar

from django.core.cache import cache

T = TypeVar("T")

HOMEPAGE_CACHE_KEY = "marketplace:homepage:v1"
CATEGORIES_CACHE_KEY = "marketplace:categories:v1"
DEFAULT_CACHE_TTL = 120


def get_or_set_cached(key: str, loader: Callable[[], T], ttl: int = DEFAULT_CACHE_TTL) -> T:
    """Fetch a value from Django's configured cache (Redis/LocMem) or compute & store it."""
    cached = cache.get(key)
    if cached is not None:
        return cached
    value = loader()
    cache.set(key, value, timeout=ttl)
    return value


def invalidate_catalog_cache() -> None:
    """Invalidate homepage and category caches after catalog mutations."""
    cache.delete_many([HOMEPAGE_CACHE_KEY, CATEGORIES_CACHE_KEY])
