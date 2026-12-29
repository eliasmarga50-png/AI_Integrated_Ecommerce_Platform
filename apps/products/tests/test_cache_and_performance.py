"""
Caching and catalog query performance tests.
"""

from __future__ import annotations

from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from apps.products.cache_utils import (
    HOMEPAGE_CACHE_KEY,
    get_or_set_cached,
    invalidate_catalog_cache,
)
from apps.products.models import Category, Product
from apps.shops.models import Shop

User = get_user_model()


class CacheAndPerformanceTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        seller = User.objects.create_user(
            username="perf_seller",
            email="perf_seller@example.com",
            password="Password123!",
            role=User.Role.SELLER,
        )
        cat = Category.objects.create(name="Perf Electronics", slug="perf-electronics")
        shop = Shop.objects.create(owner=seller, name="Perf Shop", slug="perf-shop")
        for idx in range(5):
            Product.objects.create(
                shop=shop,
                category=cat,
                name=f"Perf Item {idx}",
                slug=f"perf-item-{idx}",
                description="Fast catalog item",
                price=Decimal("1000.00") + idx,
                stock=10,
                is_available=True,
            )

    def test_catalog_cache_hit_and_invalidation(self):
        calls = 0

        def loader():
            nonlocal calls
            calls += 1
            return {"count": 5}

        first = get_or_set_cached(HOMEPAGE_CACHE_KEY, loader)
        second = get_or_set_cached(HOMEPAGE_CACHE_KEY, loader)
        self.assertEqual(first, {"count": 5})
        self.assertEqual(second, {"count": 5})
        self.assertEqual(calls, 1)

        invalidate_catalog_cache()
        third = get_or_set_cached(HOMEPAGE_CACHE_KEY, loader)
        self.assertEqual(third, {"count": 5})
        self.assertEqual(calls, 2)

    def test_product_catalog_pagination_and_bounded_queries(self):
        with self.assertNumQueries(3):
            res = self.client.get("/api/v1/products/?page=1&page_size=2")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data["items"]), 2)
        self.assertEqual(data["total"], 5)
