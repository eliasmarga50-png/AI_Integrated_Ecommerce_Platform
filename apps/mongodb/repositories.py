"""Data access boundaries and atomic MongoDB repositories."""

from typing import Any, Optional
from bson import ObjectId
from pymongo import ReturnDocument

from apps.mongodb.conventions import Collections, utc_now
from apps.mongodb.validators import validate_document


class AccessDeniedError(PermissionError):
    """Raised when an actor attempts to access or mutate another user's record."""


class BaseRepository:
    """Base MongoDB repository enforcing schema validation on writes."""

    collection_name: str = ""

    def __init__(self, db: Any) -> None:
        self.db = db
        self.collection = db[self.collection_name]

    def insert(self, doc: dict[str, Any]) -> str:
        """Validate and insert a document, returning its stringified _id."""
        validate_document(self.collection_name, doc)
        result = self.collection.insert_one(doc)
        return str(result.inserted_id)

    @staticmethod
    def _to_oid(value: str | ObjectId) -> ObjectId | str:
        if isinstance(value, ObjectId):
            return value
        try:
            return ObjectId(value)
        except Exception:
            return value


class ShopRepository(BaseRepository):
    collection_name = Collections.SHOPS

    def get_owned_shop(self, shop_id: str, owner_id: str) -> Optional[dict[str, Any]]:
        """Fetch a shop only if owned by owner_id; raises AccessDeniedError otherwise."""
        doc = self.collection.find_one({"_id": self._to_oid(shop_id)})
        if doc is None:
            return None
        if str(doc.get("owner_id")) != str(owner_id):
            raise AccessDeniedError("You do not own this shop.")
        return doc


class ProductRepository(BaseRepository):
    collection_name = Collections.PRODUCTS

    def list_available(self, category_id: Optional[str] = None, limit: int = 24) -> list[dict[str, Any]]:
        query: dict[str, Any] = {"is_available": True}
        if category_id:
            query["category_id"] = category_id
        return list(self.collection.find(query).limit(limit))

    def decrement_stock_atomic(self, product_id: str, quantity: int) -> Optional[dict[str, Any]]:
        """Atomically decrement stock only if sufficient stock is available."""
        if quantity <= 0:
            raise ValueError("Quantity must be positive.")
        updated = self.collection.find_one_and_update(
            {
                "_id": self._to_oid(product_id),
                "is_available": True,
                "stock": {"$gte": quantity},
            },
            {"$inc": {"stock": -quantity}, "$set": {"updated_at": utc_now()}},
            return_document=ReturnDocument.AFTER,
        )
        if updated and updated.get("stock", 0) == 0:
            self.collection.update_one(
                {"_id": updated["_id"]}, {"$set": {"is_available": False}}
            )
            updated["is_available"] = False
        return updated


class CartRepository(BaseRepository):
    collection_name = Collections.CARTS

    def get_or_create_cart(self, owner_id: str) -> dict[str, Any]:
        existing = self.collection.find_one({"owner_id": owner_id})
        if existing:
            return existing
        now = utc_now()
        doc = {
            "owner_id": owner_id,
            "currency": "ETB",
            "items": [],
            "created_at": now,
            "updated_at": now,
        }
        result = self.collection.insert_one(doc)
        doc["_id"] = result.inserted_id
        return doc


class OrderRepository(BaseRepository):
    collection_name = Collections.ORDERS

    def list_for_customer(self, user_id: str) -> list[dict[str, Any]]:
        """Return orders strictly scoped to the requesting customer."""
        return list(self.collection.find({"user_id": user_id}).sort("created_at", -1))

    def get_for_customer(self, order_number: str, user_id: str) -> Optional[dict[str, Any]]:
        """Fetch an order by number, enforcing customer ownership."""
        doc = self.collection.find_one({"order_number": order_number})
        if doc is None:
            return None
        if str(doc.get("user_id")) != str(user_id):
            raise AccessDeniedError("Cannot access another customer's order.")
        return doc


class PaymentRepository(BaseRepository):
    collection_name = Collections.PAYMENTS

    def mark_completed_idempotent(
        self, transaction_reference: str, gateway_reference: str
    ) -> Optional[dict[str, Any]]:
        """Atomically transition a non-completed payment to completed once."""
        return self.collection.find_one_and_update(
            {
                "transaction_reference": transaction_reference,
                "status": {"$ne": "completed"},
            },
            {
                "$set": {
                    "status": "completed",
                    "gateway_reference": gateway_reference,
                    "updated_at": utc_now(),
                }
            },
            return_document=ReturnDocument.AFTER,
        )
