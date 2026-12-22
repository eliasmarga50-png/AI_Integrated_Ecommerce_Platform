"""Tests for review, wishlist, notification, and audit MongoDB schemas."""

from django.test import SimpleTestCase
from apps.mongodb.schemas.audit import AuditEventDocument
from apps.mongodb.schemas.notifications import NotificationDocument
from apps.mongodb.schemas.reviews import ReviewDocument
from apps.mongodb.schemas.wishlists import WishlistDocument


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

    def test_wishlist_document_serialization(self):
        wl = WishlistDocument(
            user_id="user-1",
            items=[{"product_id": "prod-1", "price_at_save": "450.00"}],
        )
        payload = wl.to_dict()
        self.assertEqual(payload["name"], "Default")
        self.assertEqual(len(payload["items"]), 1)

    def test_notification_document_serialization(self):
        notif = NotificationDocument(
            user_id="user-1",
            channel="in_app",
            category="order",
            title="Order Confirmed",
            message="Order ORD-1001 is confirmed.",
        )
        payload = notif.to_dict()
        self.assertFalse(payload["is_read"])
        self.assertEqual(payload["channel"], "in_app")

    def test_audit_event_document_serialization(self):
        event = AuditEventDocument(
            actor_id="user-1",
            actor_role="customer",
            action="payment.completed",
            resource_type="payment",
            resource_id="pay-1",
        )
        payload = event.to_dict()
        self.assertEqual(payload["action"], "payment.completed")
        self.assertEqual(payload["outcome"], "success")
