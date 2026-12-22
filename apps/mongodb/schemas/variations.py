"""Product variations and attributes schema for MongoDB."""

from dataclasses import dataclass, field
from typing import Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class ProductVariationDocument(BaseDocument):
    """Represents a SKU variation in `product_variations`."""

    product_id: str = ""
    sku: str = ""
    attributes: dict[str, str] = field(default_factory=dict)  # e.g. {"size": "M", "color": "Black"}
    price_override: Optional[str] = None
    stock: int = 0
    is_available: bool = True
