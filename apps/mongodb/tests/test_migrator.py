"""Tests for idempotent MongoDB migration utilities."""

import mongomock
from django.test import TestCase

from apps.accounts.models import User
from apps.products.models import Category, Product
from apps.shops.models import Shop
from apps.mongodb.conventions import Collections
from apps.mongodb.exporter import SQLiteExporter
from apps.mongodb.migrator import MongoMigrator


class MongoMigratorTests(TestCase):
    def test_idempotent_migration_upserts_without_duplicates(self):
        seller = User.objects.create_user(
            username="m_seller",
            email="mseller@example.com",
            password="Password!123",
            role=User.Role.SELLER,
        )
        shop = Shop.objects.create(owner=seller, name="M Shop", slug="m-shop")
        cat = Category.objects.create(name="Electronics", slug="electronics")
        Product.objects.create(
            category=cat,
            shop=shop,
            name="Phone",
            slug="phone",
            description="Smart phone",
            price="5000.00",
            stock=3,
        )

        snapshot = SQLiteExporter().export_all()
        db = mongomock.MongoClient()["migrator_test_db"]
        migrator = MongoMigrator(db)

        first = migrator.migrate(snapshot)
        second = migrator.migrate(snapshot)
        self.assertEqual(first[Collections.USERS], 1)
        self.assertEqual(second[Collections.PRODUCTS], 1)
        self.assertEqual(db[Collections.USERS].count_documents({}), 1)
        self.assertEqual(db[Collections.PRODUCTS].count_documents({}), 1)
