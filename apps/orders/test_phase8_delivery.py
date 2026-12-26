"""Phase 8 tests for delivery quotes, service-area rules, and courier assignment."""

from decimal import Decimal
from django.test import TestCase
from django.urls import reverse

from apps.accounts.models import User
from apps.orders.models import DeliveryShipment, Order, SellerFulfillmentGroup
from apps.shops.models import Shop


class Phase8DeliveryTests(TestCase):
    def setUp(self) -> None:
        self.customer = User.objects.create_user(
            username="d8_cust",
            email="d8_cust@example.com",
            password="StrongPassword!123",
            role=User.Role.CUSTOMER,
        )
        self.seller = User.objects.create_user(
            username="d8_seller",
            email="d8_seller@example.com",
            password="StrongPassword!123",
            role=User.Role.SELLER,
        )
        self.shop = Shop.objects.create(owner=self.seller, name="D8 Shop", slug="d8-shop")
        self.order = Order.objects.create(
            user=self.customer,
            order_number="ORD-D8-0001",
            total_amount=Decimal("250.00"),
            shipping_address="Ginjo Guduru, Jimma",
            shipping_city="Jimma",
            shipping_phone="+251911000000",
        )
        SellerFulfillmentGroup.objects.create(
            order=self.order,
            shop=self.shop,
            subtotal_amount=Decimal("250.00"),
        )

    def test_delivery_quote_service_area_and_fees(self):
        std = self.client.get(reverse("api-delivery-quote"), {"city": "Jimma", "method": "standard"}).json()
        self.assertTrue(std["isServiceable"])
        self.assertEqual(std["fee"], 50.0)

        exp = self.client.get(reverse("api-delivery-quote"), {"city": "Jimma", "method": "express"}).json()
        self.assertEqual(exp["fee"], 120.0)

        outside = self.client.get(reverse("api-delivery-quote"), {"city": "UnknownCity"}).json()
        self.assertFalse(outside["isServiceable"])

    def test_seller_manual_courier_assignment_updates_order_status(self):
        self.client.force_login(self.seller)
        res = self.client.post(
            reverse("api-delivery-assign", args=[self.order.order_number]),
            data={"courierName": "Abebe Express", "courierPhone": "+251922000000", "status": "in_transit"},
            content_type="application/json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "in_transit")
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, Order.Status.SHIPPED)
        self.assertEqual(DeliveryShipment.objects.count(), 1)
