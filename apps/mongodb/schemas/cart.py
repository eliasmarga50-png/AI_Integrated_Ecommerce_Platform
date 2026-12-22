"""Shopping cart collection schema for MongoDB."""

from dataclasses import asdict, dataclass, field
from datetime import datetime
from decimal import Decimal
from typing import Any, Optional

from apps.mongodb.conventions import utc_now
from apps.mongodb.schemas.base import BaseDocument, decimal_to_str


@dataclass
class CartItemDocument:
    """Embedded item structure stored inside `CartDocument.items`."""

    product_id: str = ""
    product_legacy_id: Optional[int] = None
    shop_id: Optional[str] = None
    variation_sku: Optional[str] = None
    quantity: int = 1
    unit_price_snapshot: str = "0.00"
    added_at: datetime = field(default_factory=utc_now)
    updated_at: datetime = field(default_factory=utc_now)

    @property
    def subtotal(self) -> str:
        """Compute line subtotal from snapshot unit price and quantity."""
        return decimal_to_str(Decimal(self.unit_price_snapshot) * self.quantity)

    def to_dict(self) -> dict[str, Any]:
        """Serialize cart item to a dictionary."""
        data = asdict(self)
        data["subtotal"] = self.subtotal
        return data


@dataclass
class CartDocument(BaseDocument):
    """Represents a user's persistent cart in the `carts` collection."""

    owner_id: str = ""
    owner_legacy_id: Optional[int] = None
    currency: str = "ETB"
    items: list[dict[str, Any]] = field(default_factory=list)
