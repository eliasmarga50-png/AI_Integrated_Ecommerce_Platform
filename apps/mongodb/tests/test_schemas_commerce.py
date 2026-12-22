"""Tests for cart, order, and payment MongoDB schemas."""

from django.test import SimpleTestCase
from apps.mongodb.schemas.cart import CartDocument, CartItemDocument
from apps.mongodb.schemas.orders import OrderDocument, OrderItemSnapshot
from apps.mongodb.schemas.payments import PaymentDocument, TransactionReferenceDocument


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

    def test_order_item_snapshot_calculates_immutable_subtotal(self):
        snap = OrderItemSnapshot(
            product_id="prod-1",
            shop_id="shop-1",
            product_name="Yirgacheffe 1kg",
            unit_price="250.00",
            quantity=2,
        )
        payload = snap.to_dict()
        self.assertEqual(payload["subtotal"], "500.00")
        self.assertEqual(payload["product_name"], "Yirgacheffe 1kg")

    def test_payment_document_serialization(self):
        payment = PaymentDocument(
            user_id="user-1",
            order_id="ord-1",
            amount="500.00",
            gateway="chapa",
            transaction_reference="PAY-ABC123DEF456",
            idempotency_key="idem-1",
        )
        payload = payment.to_dict()
        self.assertEqual(payload["gateway"], "chapa")
        self.assertEqual(payload["transaction_reference"], "PAY-ABC123DEF456")

    def test_transaction_reference_document_serialization(self):
        ref = TransactionReferenceDocument(
            payment_id="pay-1",
            order_id="ord-1",
            gateway="telebirr",
            transaction_reference="PAY-XYZ789",
            idempotency_key="idem-xyz",
            event_type="webhook",
        )
        payload = ref.to_dict()
        self.assertEqual(payload["event_type"], "webhook")
        self.assertEqual(payload["idempotency_key"], "idem-xyz")
