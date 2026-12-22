"""Shopping cart collection schema for MongoDB."""

from dataclasses import dataclass, field
from typing import Any, Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class CartDocument(BaseDocument):
    """Represents a user's persistent cart in the `carts` collection."""

    owner_id: str = ""
    owner_legacy_id: Optional[int] = None
    currency: str = "ETB"
    items: list[dict[str, Any]] = field(default_factory=list)
