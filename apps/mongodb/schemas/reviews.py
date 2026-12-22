"""Product review collection schema for MongoDB."""

from dataclasses import dataclass
from typing import Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class ReviewDocument(BaseDocument):
    """Represents a product review in the `reviews` collection."""

    user_id: str = ""
    user_legacy_id: Optional[int] = None
    product_id: str = ""
    product_legacy_id: Optional[int] = None
    rating: int = 5
    title: str = ""
    comment: str = ""
    is_edited: bool = False
    is_verified_purchase: bool = False
