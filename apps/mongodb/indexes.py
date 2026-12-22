"""MongoDB index definitions and idempotent index creation manager."""

from dataclasses import dataclass
from typing import Any

from pymongo import ASCENDING, DESCENDING, TEXT

from apps.mongodb.conventions import Collections


@dataclass(frozen=True)
class IndexSpec:
    """Declarative MongoDB index specification."""

    collection: str
    keys: list[tuple[str, int | str]]
    name: str
    unique: bool = False
    sparse: bool = False


BASE_INDEXES: tuple[IndexSpec, ...] = (
    IndexSpec(Collections.SELLERS, [("user_id", ASCENDING)], "idx_sellers_user_id", unique=True),
    IndexSpec(Collections.SELLERS, [("verification_status", ASCENDING)], "idx_sellers_status"),
    IndexSpec(Collections.NOTIFICATIONS, [("user_id", ASCENDING), ("is_read", ASCENDING), ("created_at", DESCENDING)], "idx_notifications_user_unread"),
    IndexSpec(Collections.AUDIT_EVENTS, [("resource_type", ASCENDING), ("resource_id", ASCENDING), ("created_at", DESCENDING)], "idx_audit_resource"),
)

UNIQUE_IDENTITY_INDEXES: tuple[IndexSpec, ...] = (
    IndexSpec(Collections.USERS, [("email", ASCENDING)], "uniq_users_email", unique=True),
    IndexSpec(Collections.USERS, [("username", ASCENDING)], "uniq_users_username", unique=True),
    IndexSpec(Collections.ROLES, [("role_name", ASCENDING)], "uniq_roles_name", unique=True),
    IndexSpec(Collections.SHOPS, [("slug", ASCENDING)], "uniq_shops_slug", unique=True),
    IndexSpec(Collections.CATEGORIES, [("slug", ASCENDING)], "uniq_categories_slug", unique=True),
    IndexSpec(Collections.CATEGORIES, [("name", ASCENDING)], "uniq_categories_name", unique=True),
    IndexSpec(Collections.PRODUCTS, [("slug", ASCENDING)], "uniq_products_slug", unique=True),
    IndexSpec(Collections.CARTS, [("owner_id", ASCENDING)], "uniq_carts_owner", unique=True),
    IndexSpec(Collections.REVIEWS, [("user_id", ASCENDING), ("product_id", ASCENDING)], "uniq_reviews_user_product", unique=True),
    IndexSpec(Collections.WISHLISTS, [("user_id", ASCENDING), ("name", ASCENDING)], "uniq_wishlists_user_name", unique=True),
)

PRODUCT_DISCOVERY_INDEXES: tuple[IndexSpec, ...] = (
    IndexSpec(Collections.PRODUCTS, [("category_id", ASCENDING), ("is_available", ASCENDING), ("created_at", DESCENDING)], "idx_products_cat_avail_created"),
    IndexSpec(Collections.PRODUCTS, [("shop_id", ASCENDING), ("is_available", ASCENDING)], "idx_products_shop_avail"),
    IndexSpec(Collections.PRODUCTS, [("is_available", ASCENDING), ("average_rating", DESCENDING)], "idx_products_avail_rating"),
    IndexSpec(Collections.PRODUCTS, [("name", TEXT), ("description", TEXT)], "idx_products_text_search"),
    IndexSpec(Collections.PRODUCT_VARIATIONS, [("product_id", ASCENDING)], "idx_variations_product"),
    IndexSpec(Collections.PRODUCT_VARIATIONS, [("sku", ASCENDING)], "uniq_variations_sku", unique=True),
)

ORDER_HISTORY_INDEXES: tuple[IndexSpec, ...] = (
    IndexSpec(Collections.ORDERS, [("order_number", ASCENDING)], "uniq_orders_number", unique=True),
    IndexSpec(Collections.ORDERS, [("user_id", ASCENDING), ("created_at", DESCENDING)], "idx_orders_user_history"),
    IndexSpec(Collections.ORDERS, [("status", ASCENDING), ("created_at", DESCENDING)], "idx_orders_status_created"),
    IndexSpec(Collections.ORDERS, [("seller_groups.shop_id", ASCENDING), ("created_at", DESCENDING)], "idx_orders_seller_history"),
)

PAYMENT_REFERENCE_INDEXES: tuple[IndexSpec, ...] = (
    IndexSpec(Collections.PAYMENTS, [("transaction_reference", ASCENDING)], "uniq_payments_tx_ref", unique=True, sparse=True),
    IndexSpec(Collections.PAYMENTS, [("order_id", ASCENDING)], "uniq_payments_order_id", unique=True),
    IndexSpec(Collections.PAYMENTS, [("gateway_reference", ASCENDING)], "idx_payments_gateway_ref", sparse=True),
    IndexSpec(Collections.PAYMENTS, [("idempotency_key", ASCENDING)], "uniq_payments_idempotency", unique=True, sparse=True),
    IndexSpec(Collections.TRANSACTION_REFERENCES, [("transaction_reference", ASCENDING), ("event_type", ASCENDING)], "idx_txref_ref_event"),
    IndexSpec(Collections.TRANSACTION_REFERENCES, [("idempotency_key", ASCENDING)], "uniq_txref_idempotency", unique=True, sparse=True),
)


class IndexManager:
    """Applies declarative indexes idempotently to a MongoDB database."""

    def __init__(self, specs: tuple[IndexSpec, ...] | None = None) -> None:
        self.specs = specs if specs is not None else self.all_specs()

    @staticmethod
    def all_specs() -> tuple[IndexSpec, ...]:
        """Return all registered index specifications."""
        return (
            BASE_INDEXES
            + UNIQUE_IDENTITY_INDEXES
            + PRODUCT_DISCOVERY_INDEXES
            + ORDER_HISTORY_INDEXES
            + PAYMENT_REFERENCE_INDEXES
        )

    def ensure_all_indexes(self, db: Any) -> dict[str, list[str]]:
        """Create all configured indexes and return created index names per collection."""
        created: dict[str, list[str]] = {}
        for spec in self.specs:
            kwargs: dict[str, Any] = {"name": spec.name, "unique": spec.unique}
            if spec.sparse:
                kwargs["sparse"] = True
            result_name = db[spec.collection].create_index(spec.keys, **kwargs)
            created.setdefault(spec.collection, []).append(result_name)
        return created
