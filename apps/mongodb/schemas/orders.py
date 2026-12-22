"""Order collection schemas for MongoDB."""

from dataclasses import dataclass, field
from typing import Any, Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class OrderDocument(BaseDocument):
    """Represents a customer order in the `orders` collection."""

    order_number: str = ""
    user_id: str = ""
    user_legacy_id: Optional[int] = None
    status: str = "pending"
    total_amount: str = "0.00"
    currency: str = "ETB"
    shipping_address: str = ""
    shipping_city: str = ""
    shipping_phone: str = ""
    items: list[dict[str, Any]] = field(default_factory=list)
    seller_groups: list[dict[str, Any]] = field(default_factory=list)
