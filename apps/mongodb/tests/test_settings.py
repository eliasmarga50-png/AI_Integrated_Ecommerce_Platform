"""Tests for MongoDB settings and environment configuration."""

from django.conf import settings
from django.test import SimpleTestCase


class MongoSettingsTests(SimpleTestCase):
    def test_mongodb_settings_are_defined_with_safe_defaults(self):
        self.assertTrue(hasattr(settings, "APP_ENV"))
        self.assertTrue(hasattr(settings, "MONGODB_URI"))
        self.assertEqual(settings.MONGODB_DEV_DB, "ai_ecommerce_dev")
        self.assertEqual(settings.MONGODB_PROD_DB, "ai_ecommerce_prod")
        self.assertEqual(settings.MONGODB_TEST_DB, "ai_ecommerce_test")
        self.assertGreater(settings.MONGODB_MAX_POOL_SIZE, 0)
        self.assertGreater(settings.MONGODB_SERVER_SELECTION_TIMEOUT_MS, 0)
