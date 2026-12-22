"""Base document helpers for MongoDB schemas."""

from dataclasses import asdict, dataclass, field
from datetime import datetime
from decimal import Decimal
from typing import Any, Optional

from apps.mongodb.conventions import SCHEMA_VERSION, utc_now


def decimal_to_str(value: Decimal | str | float | int) -> str:
    """Serialize monetary/decimal values safely as canonical strings."""
    return str(Decimal(str(value)).quantize(Decimal("0.01")))


@dataclass
class BaseDocument:
    """Common metadata shared by top-level MongoDB documents."""

    legacy_id: Optional[int] = None
    schema_version: int = SCHEMA_VERSION
    created_at: datetime = field(default_factory=utc_now)
    updated_at: datetime = field(default_factory=utc_now)

    def to_dict(self) -> dict[str, Any]:
        """Convert dataclass document to a MongoDB-ready dictionary."""
        return asdict(self)
