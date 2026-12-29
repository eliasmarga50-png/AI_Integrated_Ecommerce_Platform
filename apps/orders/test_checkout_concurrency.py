"""
Checkout idempotency and inventory oversell prevention tests.
"""

from __future__ import annotations

from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from apps.cart.models import Cart, CartItem
from apps.orders.models import Order
from apps.products.models import Category, Product
from apps.shops.models import Shop

User = get_user_model()


class CheckoutConcurrencyAndIdempotencyTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.customer = User.objects.create_user(
            username="chk_customer",
            email="chk_customer@example.com",
            password="Password123!",
            role=User.Role.CUSTOMER,
        )
        seller = User.objects.create_user(
            username="chk_seller",
            email="chk_seller@example.com",
            password="Password123!",
            role=User.Role.SELLER,
        )
        cat = Category.objects.create(name="Audio", slug="audio-chk")
        shop = Shop.objects.create(owner=seller, name="Audio Shop", slug="audio-shop-chk")
        self.product = Product.objects.create(
            shop=shop,
            category=cat,
            name="Studio Mic",
            slug="studio-mic-chk",
            description="Condenser microphone",
            price=Decimal("3500.00"),
            stock=2,
            is_available=True,
        )
        cart = Cart.objects.create(owner=self.customer)
        CartItem.objects.create(cart=cart, product=self.product, quantity=2)

    def test_duplicate_idempotency_key_returns_existing_order_without_double_charge(self):
        self.client.force_authenticate(user=self.customer)
        payload = {
            "shippingAddress": "Bole Road",
            "shippingCity": "Addis Ababa",
            "shippingPhone": "+251911000000",
            "deliveryMethod": "standard",
            "idempotencyKey": "idem-release-check-1",
        }
        first = self.client.post("/api/v1/orders/checkout/", payload, format="json")
        self.assertEqual(first.status_code, 201)

        second = self.client.post("/api/v1/orders/checkout/", payload, format="json")
        self.assertIn(second.status_code, (200, 201))
        self.assertEqual(Order.objects.filter(user=self.customer).count(), 1)

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 0)
