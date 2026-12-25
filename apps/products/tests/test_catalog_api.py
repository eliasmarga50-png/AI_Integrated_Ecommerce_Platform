"""Tests for Phase 5 catalog, product detail, search suggestions, and storefront APIs."""

from django.test import TestCase
from django.urls import reverse

from apps.accounts.models import User
from apps.products.models import Category, Product
from apps.reviews.models import Review
from apps.shops.models import Shop


class CatalogAndStorefrontAPITests(TestCase):
    def setUp(self) -> None:
        self.seller = User.objects.create_user(
            username="cat_seller",
            email="cat_seller@example.com",
            password="Password!123",
            role=User.Role.SELLER,
            is_verified=True,
        )
        self.customer = User.objects.create_user(
            username="cat_cust",
            email="cat_cust@example.com",
            password="Password!123",
            role=User.Role.CUSTOMER,
        )
        self.shop = Shop.objects.create(
            owner=self.seller,
            name="Oromia Roasters",
            slug="oromia-roasters",
            description="Specialty coffee",
        )
        self.cat_coffee = Category.objects.create(name="Coffee", slug="coffee")
        self.cat_spices = Category.objects.create(name="Spices", slug="spices")
        self.p1 = Product.objects.create(
            category=self.cat_coffee,
            shop=self.shop,
            name="Yirgacheffe Beans",
            slug="yirgacheffe-beans",
            description="Single origin washed coffee",
            price="550.00",
            stock=10,
            is_available=True,
        )
        self.p2 = Product.objects.create(
            category=self.cat_spices,
            shop=self.shop,
            name="Organic Berbere",
            slug="organic-berbere",
            description="Hot chili blend",
            price="220.00",
            stock=0,
            is_available=False,
        )
        Review.objects.create(
            user=self.customer,
            product=self.p1,
            rating=5,
            title="Rich aroma",
            comment="Freshly roasted.",
        )

    def test_catalog_filtering_sorting_and_pagination(self):
        res = self.client.get(
            reverse("api-products"),
            {"category": "coffee", "in_stock": "true", "min_price": "400", "sort": "price_asc"},
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["total"], 1)
        self.assertEqual(body["items"][0]["slug"], "yirgacheffe-beans")

    def test_product_detail_includes_reviews_and_related(self):
        res = self.client.get(reverse("api-product-detail", args=[self.p1.slug]))
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["slug"], "yirgacheffe-beans")
        self.assertEqual(len(body["reviews"]), 1)
        self.assertEqual(body["reviews"][0]["title"], "Rich aroma")

    def test_search_suggestions_and_storefronts(self):
        sug = self.client.get(reverse("api-search-suggestions"), {"q": "Yirga"}).json()
        self.assertEqual(len(sug["suggestions"]), 1)
        self.assertEqual(sug["suggestions"][0]["slug"], "yirgacheffe-beans")

        shops = self.client.get(reverse("api-shops"), {"verified": "true"}).json()
        self.assertEqual(len(shops["items"]), 1)

        shop_detail = self.client.get(
            reverse("api-shop-detail", args=[self.shop.slug])
        ).json()
        self.assertEqual(shop_detail["slug"], "oromia-roasters")
        self.assertEqual(len(shop_detail["products"]), 1)
