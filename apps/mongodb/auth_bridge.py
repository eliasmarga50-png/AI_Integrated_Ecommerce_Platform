"""Authentication and password-hashing bridge for MongoDB user documents."""

from typing import Any, Optional

from django.contrib.auth.hashers import check_password, make_password

from apps.mongodb.conventions import Collections, utc_now
from apps.mongodb.schemas.roles import DEFAULT_ROLE_PERMISSIONS
from apps.mongodb.schemas.users import UserDocument
from apps.mongodb.validators import validate_document


class MongoAuthBridge:
    """Handles user registration, password verification, and RBAC against MongoDB."""

    def __init__(self, db: Any) -> None:
        self.db = db
        self.users = db[Collections.USERS]

    def register_user(
        self,
        username: str,
        email: str,
        raw_password: str,
        role: str = "customer",
        first_name: str = "",
        last_name: str = "",
        phone_number: str = "",
    ) -> dict[str, Any]:
        """Create a MongoDB user document with Django-compatible PBKDF2 password hashing."""
        doc = UserDocument(
            username=username.strip(),
            email=email.strip().lower(),
            password_hash=make_password(raw_password),
            role=role,
            first_name=first_name,
            last_name=last_name,
            phone_number=phone_number,
        ).to_dict()
        validate_document(Collections.USERS, doc)
        result = self.users.insert_one(doc)
        doc["_id"] = result.inserted_id
        return doc

    def authenticate(self, identifier: str, raw_password: str) -> Optional[dict[str, Any]]:
        """Authenticate by username or email and verify password hash."""
        normalized = identifier.strip()
        user = self.users.find_one(
            {"$or": [{"username": normalized}, {"email": normalized.lower()}]}
        )
        if not user or not user.get("is_active", True):
            return None
        if not check_password(raw_password, user.get("password_hash", "")):
            return None
        self.users.update_one(
            {"_id": user["_id"]}, {"$set": {"updated_at": utc_now()}}
        )
        return user

    @staticmethod
    def has_role(user_doc: dict[str, Any], role: str) -> bool:
        """Check whether a MongoDB user document holds the expected role."""
        return user_doc.get("role") == role

    @staticmethod
    def has_permission(user_doc: dict[str, Any], permission: str) -> bool:
        """Check whether a MongoDB user document's role grants a permission."""
        role = user_doc.get("role", "customer")
        return permission in DEFAULT_ROLE_PERMISSIONS.get(role, [])
