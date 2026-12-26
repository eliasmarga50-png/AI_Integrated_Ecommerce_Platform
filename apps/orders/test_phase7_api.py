"""Phase 7 regression tests for multi-vendor cart, checkout, fulfillment, cancellation, and returns."""

from decimal import Decimal
from django.test import TestCase
from django.urls import reverse

from apps.accounts.models import User
from apps.cart.models import Cart, CartItem
from apps.products.models import Category, Product
from apps.shops.models import Shop


class Phase7MultiVendorCheckoutTests(TestCase):
    def setUp(self) -> None:
        self.customer = User.objects.create_user(
            username="p7_cust",
            email="p7_cust@example.com",
            password="StrongPassword!123",
            role=User.Role.CUSTOMER,
        )
        self.seller1 = User.objects.create_user(
            username="p7_s1",
            email="p7_s1@example.com",
            password="StrongPassword!123",
            role=User.Role.SELLER,
        )
        self.seller2 = User.objects.create_user(
            username="p7_s2",
            email="p7_s2@example.com",
            password="StrongPassword!123",
            role=User.Role.SELLER,
        )
        self.shop1 = Shop.objects.create(owner=self.seller1, name="Shop Alpha", slug="shop-alpha")
        self.shop2 = Shop.objects.create(owner=self.seller2, name="Shop Beta", slug="shop-beta")
        self.cat = Category.objects.create(name="Goods", slug="goods")
        self.p1 = Product.objects.create(
            category=self.cat,
            shop=self.shop1,
            name="Coffee 1kg",
            slug="coffee-1kg",
            description="Roast",
            price=Decimal("400.00"),
            stock=5,
            is_available=True,
        )
        self.p2 = Product.objects.create(
            category=self.cat,
            shop=self.shop2,
            name="Honey 500g",
            slug="honey-500g",
            description="Organic",
            price=Decimal("300.00"),
            stock=2,
            is_available=True,
        )

    def test_multi_seller_cart_grouping_stale_price_and_coupon(self):
        self.client.force_login(self.customer)
        self.client.post(
            reverse("api-cart-add"),
            data={"productId": self.p1.id, "quantity": 2},
            content_type="application/json",
        )
        self.client.post(
            reverse("api-cart-add"),
            data={"productId": self.p2.id, "quantity": 1},
            content_type="application/json",
        )

        self.p1.price = Decimal("450.00")
        self.p1.save(update_fields=["price", "updated_at"])

        cart_res = self.client.get(reverse("api-cart-detail"))
        self.assertEqual(cart_res.status_code, 200)
        body = cart_res.json()
        self.assertEqual(len(body["sellerGroups"]), 2)
        self.assertEqual(len(body["stalePriceAlerts"]), 1)
        self.assertEqual(body["deliveryFee"], 100.0)

        coupon_res = self.client.post(
            reverse("api-cart-coupon-preview"),
            data={"couponCode": "WELCOME10", "deliveryMethod": "pickup"},
            content_type="application/json",
        )
        self.assertEqual(coupon_res.status_code, 200)
        self.assertEqual(coupon_res.json()["appliedCoupon"], "WELCOME10")
        self.assertEqual(coupon_res.json()["deliveryFee"], 0.0)

    def test_idempotent_multi_vendor_checkout_and_partial_fulfillment(self):
        self.client.force_login(self.customer)
        cart, _ = Cart.objects.get_or_create(owner=self.customer)
        CartItem.objects.create(cart=cart, product=self.p1, quantity=2)
        CartItem.objects.create(cart=cart, product=self.p2, quantity=2)

        payload = {
            "shippingAddress": "Ginjo Guduru, Jimma",
            "shippingCity": "Jimma",
            "shippingPhone": "+251911223344",
            "deliveryMethod": "standard",
            "couponCode": "JIMMA5",
            "idempotencyKey": "chk-idem-001",
        }
        first = self.client.post(
            reverse("api-orders-checkout"), data=payload, content_type="application/json"
        )
        self.assertEqual(first.status_code, 201)
        order_data = first.json()
        self.assertEqual(len(order_data["fulfillmentGroups"]), 2)

        duplicate = self.client.post(
            reverse("api-orders-checkout"), data=payload, content_type="application/json"
        )
        self.assertEqual(duplicate.status_code, 201)
        self.assertEqual(duplicate.json()["orderNumber"], order_data["orderNumber"])

        self.p1.refresh_from_db()
        self.p2.refresh_from_db()
        self.assertEqual(self.p1.stock, 3)
        self.assertEqual(self.p2.stock, 0)
        self.assertFalse(self.p2.is_available)

        self.client.force_login(self.seller1)
        fulfill = self.client.post(
            reverse("api-orders-fulfillment", args=[order_data["orderNumber"]]),
            data={"status": "dispatched", "trackingCode": "TRK-101"},
            content_type="application/json",
        )
        self.assertEqual(fulfill.status_code, 200)
        self.assertEqual(fulfill.json()["status"], "shipped")

    def test_order_cancellation_restores_stock_and_return_request(self):
        self.client.force_login(self.customer)
        cart, _ = Cart.objects.get_or_create(owner=self.customer)
        CartItem.objects.create(cart=cart, product=self.p1, quantity=2)

        res = self.client.post(
            reverse("api-orders-checkout"),
            data={
                "shippingAddress": "Ginjo Guduru, Jimma",
                "shippingCity": "Jimma",
                "shippingPhone": "+251911223344",
            },
            content_type="application/json",
        )
        order_number = res.json()["orderNumber"]

        cancel_res = self.client.post(reverse("api-orders-cancel", args=[order_number]))
        self.assertEqual(cancel_res.status_code, 200)
        self.assertEqual(cancel_res.json()["status"], "cancelled")

        self.p1.refresh_from_db()
        self.assertEqual(self.p1.stock, 5)

        req_res = self.client.post(
            reverse("api-orders-request", args=[order_number]),
            data={"requestType": "refund", "reason": "Cancelled before dispatch"},
            content_type="application/json",
        )
        self.assertEqual(req_res.status_code, 201)
        self.assertEqual(len(req_res.json()["requests"]), 1)

        receipt = self.client.get(reverse("api-orders-receipt", args=[order_number]))
        self.assertEqual(receipt.status_code, 200)
        self.assertEqual(receipt.json()["customerEmail"], "p7_cust@example.com")
