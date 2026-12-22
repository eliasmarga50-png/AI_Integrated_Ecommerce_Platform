"""User collection schema for MongoDB."""

from dataclasses import dataclass
from typing import Optional

from apps.mongodb.schemas.base import BaseDocument


@dataclass
class UserDocument(BaseDocument):
    """Represents a document in the `users` collection."""

    username: str = ""
    email: str = ""
    password_hash: str = ""
    first_name: str = ""
    last_name: str = ""
    phone_number: str = ""
    profile_picture_url: Optional[str] = None
    role: str = "customer"
    is_verified: bool = False
    is_active: bool = True
    is_staff: bool = False
    is_superuser: bool = False
