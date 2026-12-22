"""Tests for MongoDB migration validation."""

import mongomock
from django.test import TestCase

from apps.accounts.models import User
from apps.mongodb.conventions import Collections
from apps.mongodb.exporter import SQLiteExporter
from apps.mongodb.migration_validator import MigrationValidator
from apps.mongodb.migrator import MongoMigrator


class MigrationValidatorTests(TestCase):
    def test_validator_detects_parity_and_mismatches(self):
        User.objects.create_user(
            username="val_user",
            email="val@example.com",
            password="Password!123",
        )
        snapshot = SQLiteExporter().export_all()
        db = mongomock.MongoClient()["val_test_db"]
        MongoMigrator(db).migrate(snapshot)

        validator = MigrationValidator(db)
        ok_report = validator.validate(snapshot)
        self.assertTrue(ok_report.passed)

        db[Collections.USERS].delete_many({})
        bad_report = validator.validate(snapshot)
        self.assertFalse(bad_report.passed)
        self.assertIn(Collections.USERS, bad_report.count_mismatches)
