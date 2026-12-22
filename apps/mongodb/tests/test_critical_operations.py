"""Critical marketplace operations verification against MongoDB."""

import mongomock
from django.test import SimpleTestCase

from apps.mongodb.auth_bridge import MongoAuthBridge
from apps.mongodb.conventions import Collections
from apps.mongodb.indexes import IndexManager
from apps.mongodb.repositories import (
    AccessDeniedError,
    CartRepository,
    OrderRepository,
    PaymentRepository,
    ProductRepository,
    ShopRepository,
)


class CriticalOperationsMongoTests(SimpleTestCase):
    def setUp(self) -> None:
        self.db = mongomock.MongoClient()["critical_ops_db"]
        IndexManager().ensure_all_indexes(self.db)
        self.auth = MongoAuthBridge(self.db)
        self.shops = ShopRepository(self.db)
        self.products = ProductRepository(self.db)
        self.carts = CartRepository(self.db)
        self.orders = OrderRepository(self.db)
        self.payments = PaymentRepository(self.db)

    def test_end_to_end_critical_marketplace_operations(self):
        # 1. Registration, password hashing, login & role permissions
        seller = self.auth.register_user("seller_op", "seller@op.com", "Secret!123", role="seller")
        customer = self.auth.register_user("cust_op", "cust@op.com", "Secret!123", role="customer")
        seller_id = str(seller["_id"])
        cust_id = str(customer["_id"])

        self.assertIsNotNone(self.auth.authenticate("seller@op.com", "Secret!123"))
        self.assertTrue(self.auth.has_permission(seller, "products:manage_own"))
        self.assertFalse(self.auth.has_permission(customer, "products:manage_own"))

        # 2. Shop ownership
        shop_id = self.shops.insert({"owner_id": seller_id, "name": "Op Shop", "slug": "op-shop"})
        self.assertIsNotNone(self.shops.get_owned_shop(shop_id, seller_id))
        with self.assertRaises(AccessDeniedError):
            self.shops.get_owned_shop(shop_id, cust_id)

        # 3. Product creation, retrieval, and atomic stock decrement
        prod_id = self.products.insert({
            "category_id": "cat-1",
            "shop_id": shop_id,
            "name": "Laptop",
            "slug": "laptop",
            "price": "25000.00",
            "stock": 3,
            "is_available": True,
        })
        self.assertEqual(len(self.products.list_available()), 1)
        updated = self.products.decrement_stock_atomic(prod_id, 2)
        self.assertEqual(updated["stock"], 1)
        self.assertIsNone(self.products.decrement_stock_atomic(prod_id, 5))

        # 4. Cart persistence
        cart = self.carts.get_or_create_cart(cust_id)
        self.assertEqual(cart["owner_id"], cust_id)

        # 5. Order creation & customer isolation
        self.orders.insert({
            "order_number": "ORD-OP-001",
            "user_id": cust_id,
            "status": "pending",
            "total_amount": "50000.00",
        })
        self.assertIsNotNone(self.orders.get_for_customer("ORD-OP-001", cust_id))
        with self.assertRaises(AccessDeniedError):
            self.orders.get_for_customer("ORD-OP-001", seller_id)

        # 6. Payment reference & idempotency
        self.payments.insert({
            "user_id": cust_id,
            "order_id": "ORD-OP-001",
            "amount": "50000.00",
            "gateway": "chapa",
            "status": "pending",
            "transaction_reference": "PAY-OP-001",
        })
        self.assertIsNotNone(self.payments.mark_completed_idempotent("PAY-OP-001", "chapa-1"))
        self.assertIsNone(self.payments.mark_completed_idempotent("PAY-OP-001", "chapa-1"))

        # 7. Indexes verified
        idx_info = self.db[Collections.PAYMENTS].index_information()
        self.assertIn("uniq_payments_tx_ref", idx_info)
