"""Tests for catalog MongoDB schemas (products, categories, variations, media)."""

from django.test import SimpleTestCase
from apps.mongodb.schemas.categories import CategoryDocument
from apps.mongodb.schemas.products import ProductDocument
from apps.mongodb.schemas.variations import ProductVariationDocument


class CatalogSchemaTests(SimpleTestCase):
    def test_product_document_serialization(self):
        doc = ProductDocument(
            legacy_id=42,
            category_id="cat-1",
            shop_id="shop-1",
            name="Ethiopian Yirgacheffe",
            slug="ethiopian-yirgacheffe",
            description="Single origin coffee",
            price="450.00",
            stock=25,
        )
        payload = doc.to_dict()
        self.assertEqual(payload["slug"], "ethiopian-yirgacheffe")
        self.assertEqual(payload["price"], "450.00")
        self.assertEqual(payload["currency"], "ETB")

    def test_category_document_serialization(self):
        doc = CategoryDocument(
            legacy_id=1,
            name="Coffee & Tea",
            slug="coffee-and-tea",
            description="Local roasts",
        )
        payload = doc.to_dict()
        self.assertEqual(payload["slug"], "coffee-and-tea")
        self.assertIsNone(payload["parent_id"])

    def test_product_variation_serialization(self):
        doc = ProductVariationDocument(
            product_id="prod-1",
            sku="COFFEE-500G-DARK",
            attributes={"weight": "500g", "roast": "dark"},
            price_override="500.00",
            stock=12,
        )
        payload = doc.to_dict()
        self.assertEqual(payload["sku"], "COFFEE-500G-DARK")
        self.assertEqual(payload["attributes"]["roast"], "dark")
