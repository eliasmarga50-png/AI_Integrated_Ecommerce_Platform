"""Tests for SQLite/Django ORM data export."""

from pathlib import Path
import tempfile
from django.test import TestCase

from apps.accounts.models import User
from apps.products.models import Category, Product
from apps.shops.models import Shop
from apps.mongodb.exporter import SQLiteExporter


class SQLiteExporterTests(TestCase):
    def test_exports_users_shops_categories_and_products(self):
        seller = User.objects.create_user(
            username="seller1",
            email="seller1@example.com",
            password="Password!123",
            role=User.Role.SELLER,
        )
        shop = Shop.objects.create(owner=seller, name="Jimma Shop", slug="jimma-shop")
        cat = Category.objects.create(name="Coffee", slug="coffee")
        Product.objects.create(
            category=cat,
            shop=shop,
            name="Yirgacheffe",
            slug="yirgacheffe",
            description="Organic",
            price="300.00",
            stock=10,
        )

        exporter = SQLiteExporter()
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "export.json"
            snapshot = exporter.export_to_file(out)
            self.assertTrue(out.exists())

        counts = snapshot.counts()
        self.assertEqual(counts["users"], 1)
        self.assertEqual(counts["shops"], 1)
        self.assertEqual(counts["categories"], 1)
        self.assertEqual(counts["products"], 1)
        self.assertTrue(snapshot.users[0]["password_hash"].startswith("pbkdf2_"))
