"""Tests for MongoDB embedding and referencing rules."""

from django.test import SimpleTestCase
from apps.mongodb.conventions import Collections
from apps.mongodb.modeling_rules import RELATIONSHIP_RULES, get_rule


class ModelingRulesTests(SimpleTestCase):
    def test_all_rules_use_valid_strategies(self):
        self.assertGreaterEqual(len(RELATIONSHIP_RULES), 7)
        for rule in RELATIONSHIP_RULES:
            self.assertIn(rule.strategy, {"embed", "reference"})
            self.assertTrue(len(rule.rationale) > 10)

    def test_order_items_are_embedded_and_reviews_are_referenced(self):
        self.assertEqual(get_rule(Collections.ORDERS, "items").strategy, "embed")
        self.assertEqual(
            get_rule(Collections.PRODUCTS, Collections.REVIEWS).strategy, "reference"
        )
