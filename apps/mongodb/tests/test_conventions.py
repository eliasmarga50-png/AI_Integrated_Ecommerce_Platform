"""Tests for MongoDB database naming conventions."""

from datetime import timezone
from django.test import SimpleTestCase

from apps.mongodb.conventions import (
    Collections,
    SCHEMA_VERSION,
    is_valid_snake_case,
    utc_now,
)


class MongoNamingConventionsTests(SimpleTestCase):
    def test_all_collection_names_are_valid_snake_case_and_unique(self):
        names = Collections.all()
        self.assertEqual(len(names), len(set(names)))
        for name in names:
            self.assertTrue(is_valid_snake_case(name), f"Invalid name: {name}")

    def test_utc_now_is_timezone_aware(self):
        now = utc_now()
        self.assertEqual(now.tzinfo, timezone.utc)
        self.assertEqual(SCHEMA_VERSION, 1)
