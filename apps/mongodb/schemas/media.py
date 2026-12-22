"""Product image metadata embedded schema for MongoDB."""

from dataclasses import asdict, dataclass, field
from datetime import datetime
from typing import Optional

from apps.mongodb.conventions import utc_now


@dataclass
class ProductImageMetadata:
    """Embedded image metadata stored inside `ProductDocument.images`."""

    url: str = ""
    storage_key: str = ""
    alt_text: str = ""
    is_primary: bool = False
    mime_type: str = "image/jpeg"
    size_bytes: int = 0
    width: Optional[int] = None
    height: Optional[int] = None
    legacy_id: Optional[int] = None
    uploaded_at: datetime = field(default_factory=utc_now)

    def to_dict(self) -> dict:
        """Convert embedded image metadata to dict."""
        return asdict(self)
