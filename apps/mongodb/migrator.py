"""Idempotent MongoDB migration utilities from exported SQLite snapshots."""

from collections import defaultdict
from datetime import datetime
from decimal import Decimal
from typing import Any

from apps.mongodb.conventions import Collections
from apps.mongodb.exporter import ExportSnapshot
from apps.mongodb.indexes import IndexManager
from apps.mongodb.schemas.cart import CartDocument, CartItemDocument
from apps.mongodb.schemas.categories import CategoryDocument
from apps.mongodb.schemas.media import ProductImageMetadata
from apps.mongodb.schemas.orders import OrderDocument, OrderItemSnapshot
from apps.mongodb.schemas.payments import PaymentDocument
from apps.mongodb.schemas.products import ProductDocument
from apps.mongodb.schemas.reviews import ReviewDocument
from apps.mongodb.schemas.shops import ShopDocument
from apps.mongodb.schemas.users import UserDocument
from apps.mongodb.validators import validate_document


def _parse_dt(iso_str: str) -> datetime:
    return datetime.fromisoformat(iso_str)


class MongoMigrator:
    """Transforms an ExportSnapshot into MongoDB collections idempotently."""

    def __init__(self, db: Any) -> None:
        self.db = db

    def migrate(self, snapshot: ExportSnapshot) -> dict[str, int]:
        """Ensure indexes and upsert all exported entities into MongoDB."""
        IndexManager().ensure_all_indexes(self.db)

        user_id_map = self._migrate_users(snapshot.users)
        shop_id_map = self._migrate_shops(snapshot.shops, user_id_map)
        cat_id_map = self._migrate_categories(snapshot.categories)
        prod_id_map, prod_price_map, prod_shop_map = self._migrate_products(
            snapshot.products, snapshot.product_images, cat_id_map, shop_id_map
        )
        cart_count = self._migrate_carts(
            snapshot.carts, snapshot.cart_items, user_id_map, prod_id_map, prod_price_map, prod_shop_map
        )
        order_id_map = self._migrate_orders(
            snapshot.orders, snapshot.order_items, user_id_map, prod_id_map, prod_shop_map
        )
        pay_count = self._migrate_payments(snapshot.payments, user_id_map, order_id_map)
        rev_count = self._migrate_reviews(snapshot.reviews, user_id_map, prod_id_map)

        return {
            Collections.USERS: len(user_id_map),
            Collections.SHOPS: len(shop_id_map),
            Collections.CATEGORIES: len(cat_id_map),
            Collections.PRODUCTS: len(prod_id_map),
            Collections.CARTS: cart_count,
            Collections.ORDERS: len(order_id_map),
            Collections.PAYMENTS: pay_count,
            Collections.REVIEWS: rev_count,
        }

    def _upsert(self, collection: str, legacy_id: int, doc: dict[str, Any]) -> str:
        validate_document(collection, doc)
        self.db[collection].update_one(
            {"legacy_id": legacy_id}, {"$set": doc}, upsert=True
        )
        saved = self.db[collection].find_one({"legacy_id": legacy_id}, {"_id": 1})
        return str(saved["_id"])

    def _migrate_users(self, rows: list[dict[str, Any]]) -> dict[int, str]:
        id_map: dict[int, str] = {}
        for r in rows:
            doc = UserDocument(
                legacy_id=r["legacy_id"],
                username=r["username"],
                email=r["email"],
                password_hash=r["password_hash"],
                first_name=r.get("first_name", ""),
                last_name=r.get("last_name", ""),
                phone_number=r.get("phone_number", ""),
                role=r["role"].lower(),
                is_verified=r.get("is_verified", False),
                is_active=r.get("is_active", True),
                is_staff=r.get("is_staff", False),
                is_superuser=r.get("is_superuser", False),
                created_at=_parse_dt(r["created_at"]),
                updated_at=_parse_dt(r["updated_at"]),
            ).to_dict()
            id_map[r["legacy_id"]] = self._upsert(Collections.USERS, r["legacy_id"], doc)
        return id_map

    def _migrate_shops(
        self, rows: list[dict[str, Any]], user_id_map: dict[int, str]
    ) -> dict[int, str]:
        id_map: dict[int, str] = {}
        for r in rows:
            doc = ShopDocument(
                legacy_id=r["legacy_id"],
                owner_id=user_id_map.get(r["owner_legacy_id"], ""),
                owner_legacy_id=r["owner_legacy_id"],
                name=r["name"],
                slug=r["slug"],
                description=r.get("description", ""),
                is_active=r.get("is_active", True),
                created_at=_parse_dt(r["created_at"]),
                updated_at=_parse_dt(r["updated_at"]),
            ).to_dict()
            id_map[r["legacy_id"]] = self._upsert(Collections.SHOPS, r["legacy_id"], doc)
        return id_map

    def _migrate_categories(self, rows: list[dict[str, Any]]) -> dict[int, str]:
        id_map: dict[int, str] = {}
        for r in rows:
            doc = CategoryDocument(
                legacy_id=r["legacy_id"],
                name=r["name"],
                slug=r["slug"],
                description=r.get("description", ""),
                created_at=_parse_dt(r["created_at"]),
                updated_at=_parse_dt(r["updated_at"]),
            ).to_dict()
            id_map[r["legacy_id"]] = self._upsert(
                Collections.CATEGORIES, r["legacy_id"], doc
            )
        return id_map

    def _migrate_products(
        self,
        rows: list[dict[str, Any]],
        image_rows: list[dict[str, Any]],
        cat_id_map: dict[int, str],
        shop_id_map: dict[int, str],
    ) -> tuple[dict[int, str], dict[int, str], dict[int, str | None]]:
        images_by_prod: dict[int, list[dict[str, Any]]] = defaultdict(list)
        for img in image_rows:
            meta = ProductImageMetadata(
                url=img.get("url", ""),
                storage_key=img.get("url", ""),
                is_primary=img.get("is_primary", False),
                legacy_id=img["legacy_id"],
            ).to_dict()
            images_by_prod[img["product_legacy_id"]].append(meta)

        id_map: dict[int, str] = {}
        price_map: dict[int, str] = {}
        prod_shop_map: dict[int, str | None] = {}
        for r in rows:
            shop_oid = shop_id_map.get(r["shop_legacy_id"]) if r.get("shop_legacy_id") else None
            doc = ProductDocument(
                legacy_id=r["legacy_id"],
                category_id=cat_id_map.get(r["category_legacy_id"], ""),
                category_legacy_id=r["category_legacy_id"],
                shop_id=shop_oid,
                shop_legacy_id=r.get("shop_legacy_id"),
                name=r["name"],
                slug=r["slug"],
                description=r.get("description", ""),
                price=str(Decimal(r["price"]).quantize(Decimal("0.01"))),
                stock=int(r["stock"]),
                is_available=r.get("is_available", True),
                images=images_by_prod.get(r["legacy_id"], []),
                created_at=_parse_dt(r["created_at"]),
                updated_at=_parse_dt(r["updated_at"]),
            ).to_dict()
            pid = self._upsert(Collections.PRODUCTS, r["legacy_id"], doc)
            id_map[r["legacy_id"]] = pid
            price_map[r["legacy_id"]] = doc["price"]
            prod_shop_map[r["legacy_id"]] = shop_oid
        return id_map, price_map, prod_shop_map

    def _migrate_carts(
        self,
        carts: list[dict[str, Any]],
        cart_items: list[dict[str, Any]],
        user_id_map: dict[int, str],
        prod_id_map: dict[int, str],
        prod_price_map: dict[int, str],
        prod_shop_map: dict[int, str | None],
    ) -> int:
        items_by_cart: dict[int, list[dict[str, Any]]] = defaultdict(list)
        for ci in cart_items:
            plid = ci["product_legacy_id"]
            item_doc = CartItemDocument(
                product_id=prod_id_map.get(plid, ""),
                product_legacy_id=plid,
                shop_id=prod_shop_map.get(plid),
                quantity=ci["quantity"],
                unit_price_snapshot=prod_price_map.get(plid, "0.00"),
            ).to_dict()
            items_by_cart[ci["cart_legacy_id"]].append(item_doc)

        for c in carts:
            doc = CartDocument(
                legacy_id=c["legacy_id"],
                owner_id=user_id_map.get(c["owner_legacy_id"], ""),
                owner_legacy_id=c["owner_legacy_id"],
                items=items_by_cart.get(c["legacy_id"], []),
                created_at=_parse_dt(c["created_at"]),
                updated_at=_parse_dt(c["updated_at"]),
            ).to_dict()
            self._upsert(Collections.CARTS, c["legacy_id"], doc)
        return len(carts)

    def _migrate_orders(
        self,
        orders: list[dict[str, Any]],
        order_items: list[dict[str, Any]],
        user_id_map: dict[int, str],
        prod_id_map: dict[int, str],
        prod_shop_map: dict[int, str | None],
    ) -> dict[int, str]:
        items_by_order: dict[int, list[dict[str, Any]]] = defaultdict(list)
        for oi in order_items:
            plid = oi["product_legacy_id"]
            snap = OrderItemSnapshot(
                product_id=prod_id_map.get(plid, ""),
                product_legacy_id=plid,
                shop_id=prod_shop_map.get(plid),
                product_name=oi["product_name"],
                unit_price=oi["unit_price"],
                quantity=oi["quantity"],
                subtotal=oi["subtotal"],
            ).to_dict()
            items_by_order[oi["order_legacy_id"]].append(snap)

        id_map: dict[int, str] = {}
        for o in orders:
            doc = OrderDocument(
                legacy_id=o["legacy_id"],
                order_number=o["order_number"],
                user_id=user_id_map.get(o["user_legacy_id"], ""),
                user_legacy_id=o["user_legacy_id"],
                status=o["status"],
                total_amount=o["total_amount"],
                currency=o.get("currency", "ETB"),
                shipping_address=o["shipping_address"],
                shipping_city=o["shipping_city"],
                shipping_phone=o["shipping_phone"],
                items=items_by_order.get(o["legacy_id"], []),
                created_at=_parse_dt(o["created_at"]),
                updated_at=_parse_dt(o["updated_at"]),
            ).to_dict()
            id_map[o["legacy_id"]] = self._upsert(Collections.ORDERS, o["legacy_id"], doc)
        return id_map

    def _migrate_payments(
        self,
        payments: list[dict[str, Any]],
        user_id_map: dict[int, str],
        order_id_map: dict[int, str],
    ) -> int:
        for p in payments:
            doc = PaymentDocument(
                legacy_id=p["legacy_id"],
                user_id=user_id_map.get(p["user_legacy_id"], ""),
                user_legacy_id=p["user_legacy_id"],
                order_id=order_id_map.get(p["order_legacy_id"], ""),
                order_legacy_id=p["order_legacy_id"],
                amount=p["amount"],
                currency=p.get("currency", "ETB"),
                status=p["status"],
                gateway=p["gateway"],
                payment_method=p["payment_method"],
                transaction_reference=p.get("transaction_reference", ""),
                gateway_reference=p.get("gateway_reference"),
                idempotency_key=f"migrated-{p['legacy_id']}",
                created_at=_parse_dt(p["created_at"]),
                updated_at=_parse_dt(p["updated_at"]),
            ).to_dict()
            self._upsert(Collections.PAYMENTS, p["legacy_id"], doc)
        return len(payments)

    def _migrate_reviews(
        self,
        reviews: list[dict[str, Any]],
        user_id_map: dict[int, str],
        prod_id_map: dict[int, str],
    ) -> int:
        for r in reviews:
            doc = ReviewDocument(
                legacy_id=r["legacy_id"],
                user_id=user_id_map.get(r["user_legacy_id"], ""),
                user_legacy_id=r["user_legacy_id"],
                product_id=prod_id_map.get(r["product_legacy_id"], ""),
                product_legacy_id=r["product_legacy_id"],
                rating=r["rating"],
                title=r["title"],
                comment=r["comment"],
                is_edited=r.get("is_edited", False),
                created_at=_parse_dt(r["created_at"]),
                updated_at=_parse_dt(r["updated_at"]),
            ).to_dict()
            self._upsert(Collections.REVIEWS, r["legacy_id"], doc)
        return len(reviews)
