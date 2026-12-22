"""MongoDB $jsonSchema definitions and Python-level document validation."""

from decimal import Decimal, InvalidOperation
from typing import Any

from apps.mongodb.conventions import Collections


class DocumentValidationError(ValueError):
    """Raised when a document fails collection schema validation."""


COLLECTION_JSON_SCHEMAS: dict[str, dict[str, Any]] = {
    Collections.USERS: {
        "$jsonSchema": {
            "bsonType": "object",
            "required": ["username", "email", "password_hash", "role"],
            "properties": {
                "username": {"bsonType": "string", "minLength": 1},
                "email": {"bsonType": "string", "minLength": 3},
                "role": {"enum": ["customer", "seller", "admin"]},
            },
        }
    },
    Collections.SHOPS: {
        "$jsonSchema": {
            "bsonType": "object",
            "required": ["owner_id", "name", "slug"],
        }
    },
    Collections.PRODUCTS: {
        "$jsonSchema": {
            "bsonType": "object",
            "required": ["category_id", "name", "slug", "price", "stock"],
            "properties": {
                "stock": {"bsonType": "int", "minimum": 0},
            },
        }
    },
    Collections.ORDERS: {
        "$jsonSchema": {
            "bsonType": "object",
            "required": ["order_number", "user_id", "status", "total_amount"],
        }
    },
    Collections.PAYMENTS: {
        "$jsonSchema": {
            "bsonType": "object",
            "required": ["user_id", "order_id", "amount", "gateway", "status"],
        }
    },
    Collections.REVIEWS: {
        "$jsonSchema": {
            "bsonType": "object",
            "required": ["user_id", "product_id", "rating"],
            "properties": {
                "rating": {"bsonType": "int", "minimum": 1, "maximum": 5},
            },
        }
    },
}


def validate_document(collection: str, doc: dict[str, Any]) -> None:
    """Validate a document before writing to MongoDB."""
    schema = COLLECTION_JSON_SCHEMAS.get(collection)
    if not schema:
        return

    json_schema = schema["$jsonSchema"]
    for req in json_schema.get("required", []):
        if req not in doc or doc[req] in (None, ""):
            raise DocumentValidationError(
                f"Missing required field '{req}' for collection '{collection}'."
            )

    if collection == Collections.USERS:
        if doc["role"] not in {"customer", "seller", "admin"}:
            raise DocumentValidationError(f"Invalid user role: {doc['role']}")
    elif collection == Collections.PRODUCTS:
        if int(doc["stock"]) < 0:
            raise DocumentValidationError("Product stock cannot be negative.")
        try:
            if Decimal(str(doc["price"])) < 0:
                raise DocumentValidationError("Product price cannot be negative.")
        except (InvalidOperation, ValueError) as exc:
            raise DocumentValidationError("Product price must be a valid decimal.") from exc
    elif collection == Collections.REVIEWS:
        rating = int(doc["rating"])
        if rating < 1 or rating > 5:
            raise DocumentValidationError("Review rating must be between 1 and 5.")


def apply_collection_validators(db: Any) -> list[str]:
    """Apply $jsonSchema validators on MongoDB collections where supported."""
    applied: list[str] = []
    existing = set(db.list_collection_names())
    for collection, validator in COLLECTION_JSON_SCHEMAS.items():
        if collection not in existing:
            db.create_collection(collection)
        try:
            db.command({"collMod": collection, "validator": validator})
            applied.append(collection)
        except Exception:
            # mongomock or restricted environments may not implement collMod
            continue
    return applied
