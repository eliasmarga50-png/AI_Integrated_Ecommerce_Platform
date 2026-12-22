"""Tests for MongoDB integration compatibility verification."""

from django.test import SimpleTestCase
from apps.mongodb.compatibility import verify_mongodb_compatibility


class MongoCompatibilityTests(SimpleTestCase):
    def test_verify_mongodb_compatibility_returns_valid_report(self):
        report = verify_mongodb_compatibility()
        self.assertTrue(report.django_version.startswith("6."))
        self.assertTrue(len(report.pymongo_version) > 0)
        self.assertTrue(report.has_mongomock)
        self.assertEqual(report.strategy, "pymongo_repository_with_django_auth_bridge")
        self.assertTrue(report.supports_transactions)
