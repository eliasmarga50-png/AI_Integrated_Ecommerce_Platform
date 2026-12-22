"""End-to-end migration test using copied SQLite data and full validation."""

from pathlib import Path
import sqlite3
import tempfile
import mongomock
from django.test import TestCase

from apps.accounts.models import User
from apps.cart.models import Cart, CartItem
from apps.orders.models import Order, OrderItem
from apps.payments.models import Payment
from apps.products.models import Category, Product
from apps.reviews.models import Review
from apps.shops.models import Shop
from apps.mongodb.backup import backup_mongodb_collections, backup_sqlite_database
from apps.mongodb.exporter import SQLiteExporter
from apps.mongodb.integrity import IntegrityChecker
from apps.mongodb.migration_validator import MigrationValidator
from apps.mongodb.migrator import MongoMigrator


class MigrationEndToEndTests(TestCase):
    def test_full_migration_pipeline_from_copied_sqlite_data(self):
        seller = User.objects.create_user(
            username="e2e_seller",
            email="e2e_seller@example.com",
            password="Password!123",
            role=User.Role.SELLER,
        )
        customer = User.objects.create_user(
            username="e2e_cust",
            email="e2e_cust@example.com",
            password="Password!123",
            role=User.Role.CUSTOMER,
        )
        shop = Shop.objects.create(owner=seller, name="E2E Shop", slug="e2e-shop")
        cat = Category.objects.create(name="Spices", slug="spices")
        prod = Product.objects.create(
            category=cat,
            shop=shop,
            name="Berbere",
            slug="berbere",
            description="Authentic spice",
            price="180.00",
            stock=20,
        )
        cart = Cart.objects.create(owner=customer)
        CartItem.objects.create(cart=cart, product=prod, quantity=2)
        order = Order.objects.create(
            user=customer,
            order_number="ORD-E2E-001",
            status=Order.Status.CONFIRMED,
            total_amount="360.00",
            shipping_address="Ginjo Guduru, Jimma",
            shipping_city="Jimma",
            shipping_phone="+251911223344",
        )
        OrderItem.objects.create(
            order=order,
            product=prod,
            product_name=prod.name,
            unit_price="180.00",
            quantity=2,
            subtotal="360.00",
        )
        Payment.objects.create(
            user=customer,
            order=order,
            amount="360.00",
            gateway=Payment.Gateway.CHAPA,
            status=Payment.Status.COMPLETED,
        )
        Review.objects.create(
            user=customer,
            product=prod,
            rating=5,
            title="Excellent",
            comment="Great quality",
        )

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            # Simulate copying SQLite file for safe backup verification
            copied_sqlite = tmp_path / "copied.sqlite3"
            conn = sqlite3.connect(str(copied_sqlite))
            conn.execute("CREATE TABLE migration_marker (ok INTEGER)")
            conn.execute("INSERT INTO migration_marker VALUES (1)")
            conn.commit()
            conn.close()
            backup_manifest = backup_sqlite_database(copied_sqlite, tmp_path / "backups")
            self.assertTrue(Path(backup_manifest.backup_path).exists())

            export_file = tmp_path / "snapshot.json"
            snapshot = SQLiteExporter().export_to_file(export_file)
            self.assertTrue(export_file.exists())

            db = mongomock.MongoClient()["e2e_mongo_db"]
            MongoMigrator(db).migrate(snapshot)

            val_report = MigrationValidator(db).validate(snapshot)
            self.assertTrue(val_report.passed, f"Mismatches: {val_report}")

            integrity_report = IntegrityChecker(db).check_all()
            self.assertTrue(integrity_report.is_clean, f"Integrity issues: {integrity_report}")

            mongo_backup = backup_mongodb_collections(db, tmp_path / "mongo_backups")
            self.assertEqual(mongo_backup.record_counts["orders"], 1)
            self.assertEqual(mongo_backup.record_counts["payments"], 1)
