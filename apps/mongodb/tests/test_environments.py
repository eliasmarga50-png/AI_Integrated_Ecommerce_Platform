"""Tests for separate development, production, and test MongoDB databases."""

import mongomock
from django.test import SimpleTestCase

from apps.mongodb.connection import (
    MongoConfig,
    MongoConfigurationError,
    MongoConnectionManager,
    resolve_database_name,
    validate_distinct_databases,
)


class MongoEnvironmentSeparationTests(SimpleTestCase):
    def test_resolves_separate_dev_prod_and_test_databases(self):
        cfg = MongoConfig(
            uri="mongodb://localhost:27017",
            dev_db="market_dev",
            prod_db="market_prod",
            test_db="market_test",
        )
        validate_distinct_databases(cfg)
        self.assertEqual(resolve_database_name(cfg, "development"), "market_dev")
        self.assertEqual(resolve_database_name(cfg, "production"), "market_prod")
        self.assertEqual(resolve_database_name(cfg, "testing"), "market_test")

    def test_colliding_database_names_raise_error(self):
        cfg = MongoConfig(
            uri="mongodb://localhost:27017",
            dev_db="same_db",
            prod_db="same_db",
            test_db="market_test",
        )
        with self.assertRaises(MongoConfigurationError):
            validate_distinct_databases(cfg)

    def test_manager_returns_distinct_db_handles(self):
        client = mongomock.MongoClient()
        manager = MongoConnectionManager(
            config=MongoConfig(uri="mongodb://localhost:27017"),
            client_override=client,
        )
        self.assertNotEqual(
            manager.get_database("development").name,
            manager.get_database("production").name,
        )
