"""Order collection schemas for MongoDB."""

from dataclasses import asdict, dataclass, field
from decimal import Decimal
from typing import Any, Optional

from apps.mongodb.schemas.base import BaseDocument, decimal_to_str


@dataclass
class OrderItemSnapshot:
    """Immutable snapshot of a purchased item embedded in `OrderDocument.items`."""

    product_id: str = ""
    product_legacy_id: Optional[int] = None
    shop_id: Optional[str] = None
    product_name: str = ""
    unit_price: str = "0.00"
    quantity: int = 1
    subtotal: str = "0.00"
    variation_sku: Optional[str] = None

    def __post_init__(self) -> None:
        if self.subtotal == "0.00" and Decimal(self.unit_price) > 0:
            self.subtotal = decimal_to_str(Decimal(self.unit_price) * self.quantity)

    def to_dict(self) -> dict[str, Any]:
        """Serialize snapshot to a dictionary."""
        return asdict(self)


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
