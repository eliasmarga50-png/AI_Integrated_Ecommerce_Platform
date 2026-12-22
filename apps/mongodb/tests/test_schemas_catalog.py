"""Tests for catalog MongoDB schemas (products, categories, variations, media)."""

from django.test import SimpleTestCase
from apps.mongodb.schemas.products import ProductDocument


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
