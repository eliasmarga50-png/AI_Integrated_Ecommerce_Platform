"""Phase 6 tests for Auth, RBAC, Seller Isolation, and Admin Oversight APIs."""

from django.test import TestCase
from django.urls import reverse

from apps.accounts.models import User
from apps.products.models import Category, Product
from apps.shops.models import Shop


class Phase6DashboardAndRBACTests(TestCase):
    def setUp(self) -> None:
        self.customer = User.objects.create_user(
            username="p6_cust",
            email="p6_cust@example.com",
            password="StrongPass!123",
            role=User.Role.CUSTOMER,
        )
        self.seller1 = User.objects.create_user(
            username="p6_seller1",
            email="p6_seller1@example.com",
            password="StrongPass!123",
            role=User.Role.SELLER,
        )
        self.seller2 = User.objects.create_user(
            username="p6_seller2",
            email="p6_seller2@example.com",
            password="StrongPass!123",
            role=User.Role.SELLER,
        )
        self.admin = User.objects.create_user(
            username="p6_admin",
            email="p6_admin@example.com",
            password="StrongPass!123",
            role=User.Role.ADMIN,
        )
        self.cat = Category.objects.create(name="Beans", slug="beans")
        self.shop1 = Shop.objects.create(owner=self.seller1, name="Shop One", slug="shop-one")
        self.shop2 = Shop.objects.create(owner=self.seller2, name="Shop Two", slug="shop-two")
        self.prod1 = Product.objects.create(
            category=self.cat,
            shop=self.shop1,
            name="Seller 1 Coffee",
            slug="seller-1-coffee",
            description="Roast 1",
            price="300.00",
            stock=10,
        )
        self.prod2 = Product.objects.create(
            category=self.cat,
            shop=self.shop2,
            name="Seller 2 Coffee",
            slug="seller-2-coffee",
            description="Roast 2",
            price="400.00",
            stock=8,
        )

    def test_registration_login_and_role_isolation(self):
        # Register new customer
        reg = self.client.post(
            reverse("api-auth-register"),
            data={
                "username": "new_cust",
                "email": "new_cust@example.com",
                "password": "ComplexPassword!99",
                "role": "customer",
            },
            content_type="application/json",
        )
        self.assertEqual(reg.status_code, 201)
        self.assertEqual(reg.json()["user"]["role"], "customer")

        # Customer cannot access seller or admin dashboards
        self.assertEqual(self.client.get(reverse("api-seller-dashboard")).status_code, 403)
        self.assertEqual(self.client.get(reverse("api-admin-dashboard")).status_code, 403)

    def test_seller_data_isolation_prevents_cross_seller_mutation(self):
        self.client.force_login(self.seller1)
        res = self.client.get(reverse("api-seller-dashboard"))
        self.assertEqual(res.status_code, 200)
        slugs = [p["slug"] for p in res.json()["products"]]
        self.assertEqual(slugs, ["seller-1-coffee"])

        # Seller 1 cannot edit or delete Seller 2's product
        patch_res = self.client.patch(
            reverse("api-seller-product-detail", args=[self.prod2.slug]),
            data={"price": "1.00"},
            content_type="application/json",
        )
        self.assertEqual(patch_res.status_code, 404)

    def test_admin_can_verify_seller_and_moderate_product(self):
        self.client.force_login(self.admin)
        admin_res = self.client.get(reverse("api-admin-dashboard"))
        self.assertEqual(admin_res.status_code, 200)
        self.assertEqual(admin_res.json()["metrics"]["totalSellers"], 2)

        verify_res = self.client.patch(
            reverse("api-admin-verify-seller", args=[self.seller1.id]),
            data={"isVerified": True},
            content_type="application/json",
        )
        self.assertEqual(verify_res.status_code, 200)
        self.assertTrue(verify_res.json()["isVerified"])

        mod_res = self.client.patch(
            reverse("api-admin-moderate-product", args=[self.prod2.slug]),
            data={"isAvailable": False},
            content_type="application/json",
        )
        self.assertEqual(mod_res.status_code, 200)
        self.assertFalse(mod_res.json()["isAvailable"])
