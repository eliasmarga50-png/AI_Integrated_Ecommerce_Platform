"""Payment collection schemas for MongoDB."""

from dataclasses import dataclass
from typing import Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class PaymentDocument(BaseDocument):
    """Represents a payment record in the `payments` collection."""

    user_id: str = ""
    user_legacy_id: Optional[int] = None
    order_id: str = ""
    order_legacy_id: Optional[int] = None
    amount: str = "0.00"
    currency: str = "ETB"
    status: str = "pending"  # pending | processing | completed | failed | refunded
    gateway: str = "chapa"  # chapa | telebirr | stripe | paypal
    payment_method: str = "mobile_money"
    transaction_reference: str = ""
    gateway_reference: Optional[str] = None
    idempotency_key: str = ""
