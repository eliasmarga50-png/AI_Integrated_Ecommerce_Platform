"""Tests for cart, order, and payment MongoDB schemas."""

from django.test import SimpleTestCase
from apps.mongodb.schemas.cart import CartDocument


class CommerceSchemaTests(SimpleTestCase):
    def test_cart_document_serialization(self):
        cart = CartDocument(legacy_id=5, owner_id="user-1", currency="ETB")
        payload = cart.to_dict()
        self.assertEqual(payload["owner_id"], "user-1")
        self.assertEqual(payload["items"], [])
