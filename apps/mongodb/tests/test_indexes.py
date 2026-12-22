"""Tests for MongoDB indexes and unique constraints."""

import mongomock
from django.test import SimpleTestCase
from pymongo.errors import DuplicateKeyError

from apps.mongodb.conventions import Collections
from apps.mongodb.indexes import IndexManager


class MongoIndexTests(SimpleTestCase):
    def setUp(self) -> None:
        self.db = mongomock.MongoClient()["test_indexes_db"]
        self.manager = IndexManager()

    def test_ensure_all_indexes_creates_base_indexes(self):
        created = self.manager.ensure_all_indexes(self.db)
        self.assertIn(Collections.SELLERS, created)
        self.assertIn("idx_sellers_user_id", created[Collections.SELLERS])
        self.assertIn("idx_notifications_user_unread", created[Collections.NOTIFICATIONS])

    def test_unique_identity_constraints_reject_duplicates(self):
        self.manager.ensure_all_indexes(self.db)
        self.db[Collections.USERS].insert_one({"username": "u1", "email": "a@b.com"})
        with self.assertRaises(DuplicateKeyError):
            self.db[Collections.USERS].insert_one({"username": "u2", "email": "a@b.com"})
        self.db[Collections.REVIEWS].insert_one({"user_id": "u1", "product_id": "p1", "rating": 5})
        with self.assertRaises(DuplicateKeyError):
            self.db[Collections.REVIEWS].insert_one({"user_id": "u1", "product_id": "p1", "rating": 4})

    def test_product_discovery_indexes_created(self):
        created = self.manager.ensure_all_indexes(self.db)
        self.assertIn("idx_products_cat_avail_created", created[Collections.PRODUCTS])
        self.assertIn("idx_products_text_search", created[Collections.PRODUCTS])
        self.assertIn("uniq_variations_sku", created[Collections.PRODUCT_VARIATIONS])

    def test_order_history_indexes_created(self):
        created = self.manager.ensure_all_indexes(self.db)
        self.assertIn("uniq_orders_number", created[Collections.ORDERS])
        self.assertIn("idx_orders_user_history", created[Collections.ORDERS])
        self.assertIn("idx_orders_seller_history", created[Collections.ORDERS])

    def test_payment_reference_indexes_created(self):
        created = self.manager.ensure_all_indexes(self.db)
        self.assertIn("uniq_payments_tx_ref", created[Collections.PAYMENTS])
        self.assertIn("uniq_payments_order_id", created[Collections.PAYMENTS])
        self.assertIn("uniq_payments_idempotency", created[Collections.PAYMENTS])
        self.assertIn("uniq_txref_idempotency", created[Collections.TRANSACTION_REFERENCES])
