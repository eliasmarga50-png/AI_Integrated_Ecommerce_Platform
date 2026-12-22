"""Tests for MongoDB collection validation."""

from django.test import SimpleTestCase
from apps.mongodb.conventions import Collections
from apps.mongodb.validators import (
    COLLECTION_JSON_SCHEMAS,
    DocumentValidationError,
    validate_document,
)


class CollectionValidationTests(SimpleTestCase):
    def test_valid_product_and_review_documents_pass(self):
        validate_document(
            Collections.PRODUCTS,
            {
                "category_id": "cat-1",
                "name": "Coffee",
                "slug": "coffee",
                "price": "100.00",
                "stock": 5,
            },
        )
        validate_document(
            Collections.REVIEWS,
            {"user_id": "u1", "product_id": "p1", "rating": 5},
        )

    def test_invalid_role_negative_stock_and_bad_rating_raise(self):
        with self.assertRaises(DocumentValidationError):
            validate_document(
                Collections.USERS,
                {"username": "u", "email": "u@e.com", "password_hash": "h", "role": "root"},
            )
        with self.assertRaises(DocumentValidationError):
            validate_document(
                Collections.PRODUCTS,
                {"category_id": "c", "name": "x", "slug": "x", "price": "10.00", "stock": -1},
            )
        with self.assertRaises(DocumentValidationError):
            validate_document(
                Collections.REVIEWS,
                {"user_id": "u1", "product_id": "p1", "rating": 6},
            )
        self.assertIn(Collections.ORDERS, COLLECTION_JSON_SCHEMAS)
