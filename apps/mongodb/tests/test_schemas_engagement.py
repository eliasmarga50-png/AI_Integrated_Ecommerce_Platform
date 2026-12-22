"""Tests for review, wishlist, notification, and audit MongoDB schemas."""

from django.test import SimpleTestCase
from apps.mongodb.schemas.reviews import ReviewDocument


class EngagementSchemaTests(SimpleTestCase):
    def test_review_document_serialization(self):
        review = ReviewDocument(
            user_id="user-1",
            product_id="prod-1",
            rating=5,
            title="Great coffee",
            comment="Fresh roast and fast delivery.",
        )
        payload = review.to_dict()
        self.assertEqual(payload["rating"], 5)
        self.assertFalse(payload["is_edited"])
