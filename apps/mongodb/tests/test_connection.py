"""Tests for secure MongoDB connection management."""

import mongomock
from django.test import SimpleTestCase

from apps.mongodb.connection import (
    MongoConfig,
    MongoConfigurationError,
    MongoConnectionManager,
)


class MongoConnectionManagerTests(SimpleTestCase):
    def test_missing_uri_raises_configuration_error(self):
        manager = MongoConnectionManager(config=MongoConfig(uri=""))
        with self.assertRaises(MongoConfigurationError):
            manager.get_client()

    def test_injected_mock_client_ping_and_close(self):
        mock_client = mongomock.MongoClient()
        manager = MongoConnectionManager(
            config=MongoConfig(uri="mongodb://localhost:27017", app_env="test"),
            client_override=mock_client,
        )
        self.assertTrue(manager.ping())
        db = manager.get_database()
        self.assertEqual(db.name, "ai_ecommerce_test")
        manager.close()
        self.assertIsNone(manager._client)
