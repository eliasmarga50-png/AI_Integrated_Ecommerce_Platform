"""Tests for duplicate and orphan record detection."""

import mongomock
from django.test import SimpleTestCase

from apps.mongodb.conventions import Collections
from apps.mongodb.integrity import IntegrityChecker


class IntegrityCheckerTests(SimpleTestCase):
    def setUp(self) -> None:
        self.db = mongomock.MongoClient()["integrity_test_db"]

    def test_detects_duplicates_and_orphans(self):
        uid = str(
            self.db[Collections.USERS].insert_one({"email": "a@b.com"}).inserted_id
        )
        self.db[Collections.USERS].insert_one({"email": "a@b.com"})
        self.db[Collections.SHOPS].insert_one({"owner_id": "nonexistent", "slug": "s1"})
        self.db[Collections.ORDERS].insert_one({"user_id": uid, "order_number": "ORD-1"})

        report = IntegrityChecker(self.db).check_all()
        self.assertFalse(report.is_clean)
        self.assertIn("users.email", report.duplicates)
        self.assertIn("shops.owner_id", report.orphans)
        self.assertNotIn("orders.user_id", report.orphans)
