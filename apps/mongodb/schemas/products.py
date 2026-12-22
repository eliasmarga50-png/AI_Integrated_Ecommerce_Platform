"""Product collection schema for MongoDB."""

from dataclasses import dataclass, field
from typing import Any, Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class ProductDocument(BaseDocument):
    """Represents a product in the `products` collection."""

    category_id: str = ""
    category_legacy_id: Optional[int] = None
    shop_id: Optional[str] = None
    shop_legacy_id: Optional[int] = None
    name: str = ""
    slug: str = ""
    description: str = ""
    price: str = "0.00"
    currency: str = "ETB"
    stock: int = 0
    is_available: bool = True
    primary_image_url: Optional[str] = None
    images: list[dict[str, Any]] = field(default_factory=list)
    attributes: dict[str, Any] = field(default_factory=dict)
    average_rating: float = 0.0
    review_count: int = 0
