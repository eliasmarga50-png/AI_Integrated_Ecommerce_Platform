"""Tests for cart, order, and payment MongoDB schemas."""

from django.test import SimpleTestCase
from apps.mongodb.schemas.cart import CartDocument, CartItemDocument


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
