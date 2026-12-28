"""
Integration tests for Wishlist, Coupons, Promotions, Flash Sales, Loyalty,
Referrals, Notifications, Q&A, Review Interactions, Support Tickets, and Localization.
"""

from __future__ import annotations

from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.engagement.loyalty_service import earn_loyalty_points
from apps.engagement.models import Coupon, FlashSaleItem, Promotion
from apps.engagement.notifications_service import (
    trigger_back_in_stock_alerts,
    trigger_price_drop_alerts,
)
from apps.products.models import Category, Product
from apps.reviews.models import Review
from apps.shops.models import Shop

User = get_user_model()


class MarketplaceEngagementTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.customer = User.objects.create_user(
            username="eng_customer",
            email="eng_customer@example.com",
            password="Password123!",
            role=User.Role.CUSTOMER,
        )
        self.other_customer = User.objects.create_user(
            username="eng_other",
            email="eng_other@example.com",
            password="Password123!",
            role=User.Role.CUSTOMER,
        )
        self.seller = User.objects.create_user(
            username="eng_seller",
            email="eng_seller@example.com",
            password="Password123!",
            role=User.Role.SELLER,
        )
        self.admin = User.objects.create_user(
            username="eng_admin",
            email="eng_admin@example.com",
            password="Password123!",
            role=User.Role.ADMIN,
            is_staff=True,
        )

        self.category = Category.objects.create(name="Electronics", slug="electronics-eng")
        self.shop = Shop.objects.create(
            owner=self.seller,
            name="Oromia Tech",
            slug="oromia-tech-eng",
        )
        self.product = Product.objects.create(
            shop=self.shop,
            category=self.category,
            name="Solar Power Bank",
            slug="solar-power-bank",
            description="20000mAh portable solar charger.",
            price=Decimal("2000.00"),
            stock=10,
            is_available=True,
        )
        self.review = Review.objects.create(
            product=self.product,
            user=self.customer,
            rating=5,
            title="Works well",
            comment="Charges fast in sunlight.",
        )

    def test_persistent_wishlist_add_list_remove(self):
        self.client.force_authenticate(user=self.customer)
        add_res = self.client.post(
            "/api/v1/wishlist/",
            {"productId": self.product.id},
            format="json",
        )
        self.assertEqual(add_res.status_code, 201)

        list_res = self.client.get("/api/v1/wishlist/")
        self.assertEqual(len(list_res.json()["items"]), 1)

        del_res = self.client.delete(f"/api/v1/wishlist/?productId={self.product.id}")
        self.assertTrue(del_res.json()["removed"])

    def test_coupon_creation_expiration_and_redemption(self):
        self.client.force_authenticate(user=self.seller)
        create_res = self.client.post(
            "/api/v1/coupons/",
            {
                "code": "ETHIO20",
                "discountType": "percent",
                "discountValue": "20",
                "minOrderAmount": "500",
                "maxUses": 2,
                "expiresInHours": 24,
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, 201)

        self.client.force_authenticate(user=self.customer)
        redeem_res = self.client.post(
            "/api/v1/coupons/redeem/",
            {"code": "ETHIO20", "subtotal": "1000.00"},
            format="json",
        )
        self.assertEqual(redeem_res.status_code, 200)
        self.assertEqual(redeem_res.json()["discountApplied"], 200.0)

        # Expired coupon is rejected
        Coupon.objects.create(
            code="EXPIRED10",
            discount_type=Coupon.DiscountType.PERCENT,
            discount_value=Decimal("10.00"),
            expires_at=timezone.now() - timedelta(hours=1),
        )
        expired_res = self.client.post(
            "/api/v1/coupons/redeem/",
            {"code": "EXPIRED10", "subtotal": "1000.00"},
            format="json",
        )
        self.assertEqual(expired_res.status_code, 400)

    def test_flash_sale_inventory_claim_and_exhaustion(self):
        now = timezone.now()
        promo = Promotion.objects.create(
            title="Weekend Flash",
            shop=self.shop,
            discount_percent=Decimal("25.00"),
            starts_at=now - timedelta(hours=1),
            ends_at=now + timedelta(hours=5),
        )
        flash = FlashSaleItem.objects.create(
            promotion=promo,
            product=self.product,
            sale_price=Decimal("1500.00"),
            allocated_stock=1,
        )

        self.client.force_authenticate(user=self.customer)
        first = self.client.post(f"/api/v1/promotions/flash/{flash.id}/claim/", {"quantity": 1}, format="json")
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.json()["remainingStock"], 0)

        second = self.client.post(f"/api/v1/promotions/flash/{flash.id}/claim/", {"quantity": 1}, format="json")
        self.assertEqual(second.status_code, 400)

    def test_loyalty_and_referral_abuse_prevention(self):
        earn_loyalty_points(user=self.customer, points=150, reason="Order reward")
        self.client.force_authenticate(user=self.customer)

        redeem_res = self.client.post("/api/v1/loyalty/", {"points": 50}, format="json")
        self.assertEqual(redeem_res.status_code, 200)
        self.assertEqual(redeem_res.json()["pointsBalance"], 100)
        self.assertEqual(redeem_res.json()["discountEtb"], 50.0)

        # Referral code self-referral blocked
        code_res = self.client.get("/api/v1/referrals/")
        code = code_res.json()["code"]
        self_ref = self.client.post("/api/v1/referrals/", {"code": code}, format="json")
        self.assertEqual(self_ref.status_code, 400)

        # Another customer redeems once, duplicate blocked
        self.client.force_authenticate(user=self.other_customer)
        ok_ref = self.client.post("/api/v1/referrals/", {"code": code}, format="json")
        self.assertEqual(ok_ref.status_code, 201)
        dup_ref = self.client.post("/api/v1/referrals/", {"code": code}, format="json")
        self.assertEqual(dup_ref.status_code, 400)

    def test_notifications_and_stock_price_alerts(self):
        self.client.force_authenticate(user=self.customer)
        self.client.post(
            "/api/v1/alerts/watch/",
            {"productId": self.product.id, "watchType": "back_in_stock"},
            format="json",
        )
        self.client.post(
            "/api/v1/alerts/watch/",
            {"productId": self.product.id, "watchType": "price_drop", "targetPrice": "1800.00"},
            format="json",
        )

        self.product.price = Decimal("1750.00")
        self.product.save(update_fields=["price"])
        self.assertEqual(trigger_back_in_stock_alerts(self.product), 1)
        self.assertEqual(trigger_price_drop_alerts(self.product), 1)

        notif_res = self.client.get("/api/v1/notifications/")
        self.assertEqual(notif_res.json()["unreadCount"], 2)

    def test_shop_follow_qa_and_review_interactions(self):
        self.client.force_authenticate(user=self.customer)
        follow_res = self.client.post(f"/api/v1/shops/{self.shop.slug}/follow/")
        self.assertTrue(follow_res.json()["isFollowing"])

        q_res = self.client.post(
            f"/api/v1/products/{self.product.slug}/questions/",
            {"question": "Is it waterproof for outdoor hiking?"},
            format="json",
        )
        self.assertEqual(q_res.status_code, 201)
        q_id = q_res.json()["id"]

        vote_res = self.client.post(f"/api/v1/reviews/{self.review.id}/helpful/")
        self.assertTrue(vote_res.json()["voted"])

        self.client.force_authenticate(user=self.seller)
        ans_res = self.client.post(
            f"/api/v1/questions/{q_id}/answer/",
            {"answer": "Yes, IP65 splash-resistant."},
            format="json",
        )
        self.assertEqual(ans_res.status_code, 200)

        resp_res = self.client.post(
            f"/api/v1/reviews/{self.review.id}/seller-response/",
            {"message": "Thank you for your feedback!"},
            format="json",
        )
        self.assertEqual(resp_res.status_code, 200)

    def test_support_tickets_and_localization_preferences(self):
        self.client.force_authenticate(user=self.customer)
        pref_res = self.client.patch(
            "/api/v1/preferences/",
            {"language": "om", "preferredCity": "Jimma", "marketingEmailConsent": True},
            format="json",
        )
        self.assertEqual(pref_res.status_code, 200)
        self.assertEqual(pref_res.json()["language"], "om")
        self.assertEqual(pref_res.json()["currency"], "ETB")

        ticket_res = self.client.post(
            "/api/v1/support/tickets/",
            {"subject": "Delayed delivery", "message": "Order has not arrived yet.", "orderNumber": "ORD-1"},
            format="json",
        )
        self.assertEqual(ticket_res.status_code, 201)
        ticket_id = ticket_res.json()["id"]

        self.client.force_authenticate(user=self.other_customer)
        forbidden = self.client.post(
            f"/api/v1/support/tickets/{ticket_id}/messages/",
            {"message": "Snooping"},
            format="json",
        )
        self.assertEqual(forbidden.status_code, 403)

        self.client.force_authenticate(user=self.admin)
        admin_reply = self.client.post(
            f"/api/v1/support/tickets/{ticket_id}/messages/",
            {"message": "Courier dispatched today.", "status": "resolved"},
            format="json",
        )
        self.assertEqual(admin_reply.status_code, 201)
        self.assertEqual(admin_reply.json()["ticketStatus"], "resolved")
