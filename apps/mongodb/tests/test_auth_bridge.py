"""Tests for MongoDB password hashing and authentication bridge."""

import mongomock
from django.contrib.auth.hashers import make_password
from django.test import SimpleTestCase

from apps.mongodb.auth_bridge import MongoAuthBridge
from apps.mongodb.conventions import Collections
from apps.mongodb.indexes import IndexManager


class MongoAuthBridgeTests(SimpleTestCase):
    def setUp(self) -> None:
        self.db = mongomock.MongoClient()["test_auth_db"]
        IndexManager().ensure_all_indexes(self.db)
        self.auth = MongoAuthBridge(self.db)

    def test_register_and_authenticate_preserves_django_password_hashing(self):
        user = self.auth.register_user(
            username="abebe",
            email="Abebe@Example.com",
            raw_password="StrongPassword!123",
            role="seller",
        )
        self.assertTrue(user["password_hash"].startswith("pbkdf2_"))
        self.assertIsNotNone(self.auth.authenticate("abebe", "StrongPassword!123"))
        self.assertIsNotNone(self.auth.authenticate("abebe@example.com", "StrongPassword!123"))
        self.assertIsNone(self.auth.authenticate("abebe", "wrong"))

    def test_migrated_django_hash_authenticates_and_checks_permissions(self):
        self.db[Collections.USERS].insert_one({
            "username": "legacy_admin",
            "email": "admin@example.com",
            "password_hash": make_password("AdminPass!999"),
            "role": "admin",
            "is_active": True,
        })
        user = self.auth.authenticate("legacy_admin", "AdminPass!999")
        self.assertIsNotNone(user)
        self.assertTrue(self.auth.has_role(user, "admin"))
        self.assertTrue(self.auth.has_permission(user, "sellers:verify"))
        self.assertFalse(self.auth.has_role(user, "customer"))
