"""Tests for cart, order, and payment MongoDB schemas."""

from django.test import SimpleTestCase
from apps.mongodb.schemas.cart import CartDocument, CartItemDocument
from apps.mongodb.schemas.orders import OrderDocument


class CommerceSchemaTests(SimpleTestCase):
    def test_cart_document_serialization(self):
        cart = CartDocument(legacy_id=5, owner_id="user-1", currency="ETB")
        payload = cart.to_dict()
        self.assertEqual(payload["owner_id"], "user-1")
        self.assertEqual(payload["items"], [])

    def test_cart_item_subtotal_and_serialization(self):
        item = CartItemDocument(
            product_id="prod-1",
            quantity=3,
            unit_price_snapshot="120.50",
        )
        payload = item.to_dict()
        self.assertEqual(payload["subtotal"], "361.50")
        self.assertEqual(payload["quantity"], 3)

    def test_order_document_serialization(self):
        order = OrderDocument(
            order_number="ORD-20261222-0001",
            user_id="user-1",
            total_amount="500.00",
            shipping_address="Ginjo Guduru, Jimma",
            shipping_city="Jimma",
            shipping_phone="+251911000000",
        )
        payload = order.to_dict()
        self.assertEqual(payload["order_number"], "ORD-20261222-0001")
        self.assertEqual(payload["status"], "pending")
