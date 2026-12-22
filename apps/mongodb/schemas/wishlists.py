"""Wishlist collection schema for MongoDB."""

from dataclasses import dataclass, field
from typing import Any

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class WishlistDocument(BaseDocument):
    """Represents a customer's saved products in the `wishlists` collection."""

    user_id: str = ""
    name: str = "Default"
    items: list[dict[str, Any]] = field(default_factory=list)
