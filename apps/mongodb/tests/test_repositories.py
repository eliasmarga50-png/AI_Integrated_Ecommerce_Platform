"""Tests for MongoDB data access boundaries and atomic repositories."""

import mongomock
from django.test import SimpleTestCase

from apps.mongodb.repositories import (
    AccessDeniedError,
    CartRepository,
    OrderRepository,
    PaymentRepository,
    ProductRepository,
    ShopRepository,
)


class RepositoryBoundaryTests(SimpleTestCase):
    def setUp(self) -> None:
        self.db = mongomock.MongoClient()["test_repo_db"]

    def test_shop_and_order_ownership_isolation(self):
        shops = ShopRepository(self.db)
        shop_id = shops.insert({"owner_id": "seller-1", "name": "S1", "slug": "s1"})
        self.assertIsNotNone(shops.get_owned_shop(shop_id, "seller-1"))
        with self.assertRaises(AccessDeniedError):
            shops.get_owned_shop(shop_id, "seller-2")

        orders = OrderRepository(self.db)
        orders.insert({
            "order_number": "ORD-1",
            "user_id": "cust-1",
            "status": "pending",
            "total_amount": "100.00",
        })
        self.assertEqual(len(orders.list_for_customer("cust-1")), 1)
        self.assertEqual(len(orders.list_for_customer("cust-2")), 0)
        with self.assertRaises(AccessDeniedError):
            orders.get_for_customer("ORD-1", "cust-2")

    def test_atomic_stock_decrement_and_idempotent_payment(self):
        products = ProductRepository(self.db)
        pid = products.insert({
            "category_id": "cat-1",
            "name": "Item",
            "slug": "item",
            "price": "50.00",
            "stock": 2,
            "is_available": True,
        })
        updated = products.decrement_stock_atomic(pid, 2)
        self.assertIsNotNone(updated)
        self.assertEqual(updated["stock"], 0)
        self.assertFalse(updated["is_available"])
        self.assertIsNone(products.decrement_stock_atomic(pid, 1))

        payments = PaymentRepository(self.db)
        payments.insert({
            "user_id": "cust-1",
            "order_id": "ord-1",
            "amount": "100.00",
            "gateway": "chapa",
            "status": "pending",
            "transaction_reference": "PAY-123",
        })
        first = payments.mark_completed_idempotent("PAY-123", "chapa-ref-1")
        second = payments.mark_completed_idempotent("PAY-123", "chapa-ref-1")
        self.assertIsNotNone(first)
        self.assertIsNone(second)

    def test_cart_get_or_create(self):
        carts = CartRepository(self.db)
        c1 = carts.get_or_create_cart("cust-1")
        c2 = carts.get_or_create_cart("cust-1")
        self.assertEqual(c1["_id"], c2["_id"])
