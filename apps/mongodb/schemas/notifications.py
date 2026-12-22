"""Notification collection schema for MongoDB."""

from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class NotificationDocument(BaseDocument):
    """Represents an in-app/email/SMS notification in `notifications`."""

    user_id: str = ""
    channel: str = "in_app"  # in_app | email | sms
    category: str = "order"  # order | payment | inventory | system
    title: str = ""
    message: str = ""
    is_read: bool = False
    read_at: Optional[datetime] = None
    metadata: dict[str, Any] = field(default_factory=dict)
