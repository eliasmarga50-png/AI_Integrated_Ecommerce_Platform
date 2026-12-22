"""Audit event collection schema for MongoDB."""

from dataclasses import dataclass, field
from typing import Any, Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class AuditEventDocument(BaseDocument):
    """Represents an immutable security/financial audit event in `audit_events`."""

    actor_id: Optional[str] = None
    actor_role: str = "system"
    action: str = ""  # e.g. payment.completed, order.created, seller.verified
    resource_type: str = ""
    resource_id: str = ""
    outcome: str = "success"  # success | failure | denied
    details: dict[str, Any] = field(default_factory=dict)
