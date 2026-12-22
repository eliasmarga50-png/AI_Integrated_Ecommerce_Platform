"""Seller collection schema for MongoDB."""

from dataclasses import dataclass, field
from typing import Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class SellerProfileDocument(BaseDocument):
    """Represents a seller business profile in the `sellers` collection."""

    user_id: str = ""
    business_name: str = ""
    business_registration_number: str = ""
    tax_id: str = ""
    verification_status: str = "pending"  # pending | verified | rejected | suspended
    verified_by_admin_id: Optional[str] = None
    payout_provider: str = "chapa"
    payout_account_ref: str = ""
    shop_ids: list[str] = field(default_factory=list)
    is_active: bool = True
