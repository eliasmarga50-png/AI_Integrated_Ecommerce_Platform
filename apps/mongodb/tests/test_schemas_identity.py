"""Tests for identity, role, seller, and shop MongoDB schemas."""

from django.test import SimpleTestCase
from apps.mongodb.schemas.roles import DEFAULT_ROLE_PERMISSIONS, RolePermissionDocument
from apps.mongodb.schemas.sellers import SellerProfileDocument
from apps.mongodb.schemas.shops import ShopDocument
from apps.mongodb.schemas.users import UserDocument


class IdentitySchemaTests(SimpleTestCase):
    def test_user_document_serialization(self):
        doc = UserDocument(
            legacy_id=1,
            username="abebe",
            email="abebe@example.com",
            password_hash="pbkdf2_sha256$...",
            role="customer",
        )
        payload = doc.to_dict()
        self.assertEqual(payload["username"], "abebe")
        self.assertEqual(payload["email"], "abebe@example.com")
        self.assertEqual(payload["role"], "customer")
        self.assertEqual(payload["schema_version"], 1)

    def test_role_permission_structure(self):
        doc = RolePermissionDocument(
            role_name="seller",
            description="Verified vendor role",
            permissions=DEFAULT_ROLE_PERMISSIONS["seller"],
        )
        payload = doc.to_dict()
        self.assertEqual(payload["role_name"], "seller")
        self.assertIn("products:manage_own", payload["permissions"])

    def test_seller_document_serialization(self):
        doc = SellerProfileDocument(
            user_id="user-1",
            business_name="Jimma Coffee Co.",
            verification_status="pending",
        )
        payload = doc.to_dict()
        self.assertEqual(payload["business_name"], "Jimma Coffee Co.")
        self.assertEqual(payload["verification_status"], "pending")

    def test_shop_document_serialization(self):
        doc = ShopDocument(
            legacy_id=10,
            owner_id="user-1",
            name="Ginjo Tech",
            slug="ginjo-tech",
        )
        payload = doc.to_dict()
        self.assertEqual(payload["slug"], "ginjo-tech")
        self.assertTrue(payload["is_active"])
