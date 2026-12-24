"""Tests for the dynamic homepage REST API endpoint."""

from django.test import TestCase
from django.urls import reverse

from apps.accounts.models import User
from apps.products.models import Category, Product
from apps.shops.models import Shop


class HomepageAPITests(TestCase):
    def test_homepage_api_returns_real_database_records(self):
        seller = User.objects.create_user(
            username="api_seller",
            email="api_seller@example.com",
            password="Password!123",
            role=User.Role.SELLER,
            is_verified=True,
        )
        shop = Shop.objects.create(owner=seller, name="Jimma Crafts", slug="jimma-crafts")
        cat = Category.objects.create(name="Crafts", slug="crafts")
        Product.objects.create(
            category=cat,
            shop=shop,
            name="Handwoven Basket",
            slug="handwoven-basket",
            description="Traditional basket",
            price="750.00",
            stock=5,
            is_available=True,
        )

        response = self.client.get(reverse("api-homepage"))
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["stats"]["productCount"], 1)
        self.assertEqual(data["stats"]["shopCount"], 1)
        self.assertEqual(data["categories"][0]["slug"], "crafts")
        self.assertEqual(data["featuredProducts"][0]["slug"], "handwoven-basket")
        self.assertEqual(data["featuredShops"][0]["slug"], "jimma-crafts")
