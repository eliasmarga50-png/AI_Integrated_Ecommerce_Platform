"""Category collection schema for MongoDB."""

from dataclasses import dataclass
from typing import Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class CategoryDocument(BaseDocument):
    """Represents a product category in the `categories` collection."""

    name: str = ""
    slug: str = ""
    description: str = ""
    parent_id: Optional[str] = None
    is_active: bool = True
    display_order: int = 0
