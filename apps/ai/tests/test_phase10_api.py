"""
Phase 10 integration tests for AI Seller Copilot, Admin Analytics,
Data Isolation, Usage Limits, Human Moderation Approval, and CSV Export.
"""

from __future__ import annotations

from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from apps.ai.admin_analytics import record_marketplace_event
from apps.orders.models import Order, OrderItem
from apps.products.models import Category, Product
from apps.reviews.models import Review
from apps.shops.models import Shop

User = get_user_model()


class Phase10AICopilotAndAdminTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.customer = User.objects.create_user(
            username="p10_customer",
            email="p10_customer@example.com",
            password="Password123!",
            role=User.Role.CUSTOMER,
        )
        self.seller_a = User.objects.create_user(
            username="p10_seller_a",
            email="p10_seller_a@example.com",
            password="Password123!",
            role=User.Role.SELLER,
        )
        self.seller_b = User.objects.create_user(
            username="p10_seller_b",
            email="p10_seller_b@example.com",
            password="Password123!",
            role=User.Role.SELLER,
        )
        self.admin = User.objects.create_user(
            username="p10_admin",
            email="p10_admin@example.com",
            password="Password123!",
            role=User.Role.ADMIN,
            is_staff=True,
        )

        self.cat_electronics = Category.objects.create(
            name="Electronics",
            slug="electronics-p10",
        )
        self.cat_home = Category.objects.create(
            name="Home & Kitchen",
            slug="home-kitchen-p10",
        )

        self.shop_a = Shop.objects.create(
            owner=self.seller_a,
            name="Alpha Electronics",
            slug="alpha-electronics-p10",
        )
        self.shop_b = Shop.objects.create(
            owner=self.seller_b,
            name="Beta Home Store",
            slug="beta-home-p10",
        )

        self.prod_a = Product.objects.create(
            shop=self.shop_a,
            category=self.cat_electronics,
            name="Alpha Wireless Mouse",
            slug="alpha-wireless-mouse",
            description="Ergonomic wireless mouse with silent clicks.",
            price=Decimal("1500.00"),
            stock=3,
            is_available=True,
        )
        self.prod_b = Product.objects.create(
            shop=self.shop_b,
            category=self.cat_home,
            name="Beta Counterfeit Mug",
            slug="beta-counterfeit-mug",
            description="Ceramic mug.",
            price=Decimal("450.00"),
            stock=25,
            is_available=True,
        )

        Review.objects.create(
            product=self.prod_a,
            user=self.customer,
            rating=2,
            title="Slow delivery",
            comment="Mouse is fine but battery arrived damaged.",
        )

        order = Order.objects.create(
            user=self.customer,
            order_number="ORD-P10-0001",
            total_amount=Decimal("1500.00"),
            status="delivered",
            shipping_address="Addis Ababa",
        )
        OrderItem.objects.create(
            order=order,
            product=self.prod_a,
            product_name=self.prod_a.name,
            unit_price=self.prod_a.price,
            quantity=1,
            subtotal=self.prod_a.price,
            shop=self.shop_a,
        )

    def test_seller_listing_assist_requires_approval_and_does_not_auto_save(self):
        before_count = Product.objects.count()
        self.client.force_authenticate(user=self.seller_a)
        res = self.client.post(
            "/api/v1/ai/seller/listing-assist/",
            {
                "title": "USB-C Mechanical Keyboard",
                "notes": "Hot-swappable switches, aluminum frame, electronics accessory",
                "price": "3200",
                "hasImage": True,
            },
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertTrue(data["requiresApproval"])
        self.assertFalse(data["approved"])
        self.assertIn("suggestedTitle", data)
        self.assertIn("suggestedDescription", data)
        self.assertIn("suggestedKeywords", data)
        self.assertEqual(data["suggestedCategory"]["slug"], "electronics-p10")
        self.assertGreaterEqual(data["qualityFeedback"]["score"], 50)
        self.assertEqual(Product.objects.count(), before_count)

    @override_settings(AI_DAILY_REQUEST_LIMIT=1)
    def test_seller_ai_usage_limit_enforced(self):
        self.client.force_authenticate(user=self.seller_a)
        first = self.client.post(
            "/api/v1/ai/seller/listing-assist/",
            {"title": "Gaming Headset"},
            format="json",
        )
        self.assertEqual(first.status_code, 200)
        second = self.client.post(
            "/api/v1/ai/seller/listing-assist/",
            {"title": "Gaming Headset Pro"},
            format="json",
        )
        self.assertEqual(second.status_code, 429)

    def test_seller_insights_data_isolation_and_empty_dataset(self):
        self.client.force_authenticate(user=self.seller_a)
        res_a = self.client.get("/api/v1/ai/seller/insights/")
        self.assertEqual(res_a.status_code, 200)
        data_a = res_a.json()
        self.assertEqual(data_a["shop"]["slug"], "alpha-electronics-p10")
        self.assertEqual(data_a["salesSummary"]["orders30d"], 1)
        self.assertEqual(len(data_a["lowStockAlerts"]), 1)
        self.assertEqual(data_a["lowStockAlerts"][0]["slug"], "alpha-wireless-mouse")
        self.assertEqual(data_a["reviewSentiment"]["counts"]["negative"], 1)

        # Ensure Seller B's product does not leak into Seller A's insights
        top_names = [p["name"] for p in data_a["topProducts"]]
        self.assertNotIn("Beta Counterfeit Mug", top_names)

        # New seller with empty shop dataset
        new_seller = User.objects.create_user(
            username="p10_new_seller",
            email="p10_new_seller@example.com",
            password="Password123!",
            role=User.Role.SELLER,
        )
        Shop.objects.create(owner=new_seller, name="Empty Shop", slug="empty-shop-p10")
        self.client.force_authenticate(user=new_seller)
        res_empty = self.client.get("/api/v1/ai/seller/insights/")
        self.assertEqual(res_empty.status_code, 200)
        self.assertEqual(res_empty.json()["salesSummary"]["revenue30d"], 0.0)
        self.assertEqual(res_empty.json()["lowStockAlerts"], [])

    def test_admin_analytics_permissions_filters_and_csv_export(self):
        self.client.force_authenticate(user=self.seller_a)
        self.assertEqual(self.client.get("/api/v1/ai/admin/analytics/").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/ai/admin/moderation/").status_code, 403)

        self.client.force_authenticate(user=self.admin)
        res = self.client.get("/api/v1/ai/admin/analytics/?days=30&category=electronics-p10")
        self.assertEqual(res.status_code, 200)
        payload = res.json()
        self.assertEqual(payload["kpis"]["gmv"], 1500.0)
        self.assertEqual(payload["filters"]["categorySlug"], "electronics-p10")
        self.assertIn("executiveSummary", payload)

        csv_res = self.client.get("/api/v1/ai/admin/analytics/export/?days=30")
        self.assertEqual(csv_res.status_code, 200)
        self.assertIn("text/csv", csv_res["Content-Type"])
        self.assertIn("GMV (ETB)", csv_res.content.decode("utf-8"))

    def test_admin_moderation_requires_human_decision(self):
        self.client.force_authenticate(user=self.admin)
        queue_res = self.client.get("/api/v1/ai/admin/moderation/")
        self.assertEqual(queue_res.status_code, 200)
        items = queue_res.json()["items"]
        flagged = [i for i in items if i["productId"] == self.prod_b.id]
        self.assertTrue(len(flagged) == 1)
        self.assertTrue(flagged[0]["requiresHumanApproval"])

        decision_res = self.client.post(
            f"/api/v1/ai/admin/moderation/{self.prod_b.id}/decision/",
            {"decision": "reject", "note": "Counterfeit keyword violation"},
            format="json",
        )
        self.assertEqual(decision_res.status_code, 200)
        self.prod_b.refresh_from_db()
        self.assertFalse(self.prod_b.is_available)

    def test_privacy_conscious_event_redacts_sensitive_fields(self):
        log = record_marketplace_event(
            event="product_view",
            user=self.customer,
            metadata={"product": "mouse", "email": "secret@example.com", "note": "contact me at 0911223344"},
        )
        self.assertNotIn("email", log.metadata)
        self.assertNotIn("0911223344", log.metadata["note"])
