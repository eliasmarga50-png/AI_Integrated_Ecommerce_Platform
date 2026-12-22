"""Shop collection schema for MongoDB."""

from dataclasses import dataclass
from typing import Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class ShopDocument(BaseDocument):
    """Represents a vendor storefront in the `shops` collection."""

    owner_id: str = ""
    owner_legacy_id: Optional[int] = None
    name: str = ""
    slug: str = ""
    description: str = ""
    logo_url: Optional[str] = None
    is_active: bool = True
    is_verified: bool = False
    location_city: str = ""
    location_region: str = ""
