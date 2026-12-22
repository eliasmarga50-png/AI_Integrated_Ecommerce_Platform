"""Canonical MongoDB collection names, field naming, and timestamp conventions."""

from datetime import datetime, timezone
import re

SNAKE_CASE_PATTERN = re.compile(r"^[a-z][a-z0-9_]*$")
SCHEMA_VERSION = 1


class Collections:
    """Authoritative MongoDB collection names (plural snake_case)."""

    USERS = "users"
    ROLES = "roles"
    SELLERS = "sellers"
    SHOPS = "shops"
    CATEGORIES = "categories"
    PRODUCTS = "products"
    PRODUCT_VARIATIONS = "product_variations"
    CARTS = "carts"
    ORDERS = "orders"
    PAYMENTS = "payments"
    TRANSACTION_REFERENCES = "transaction_references"
    REVIEWS = "reviews"
    WISHLISTS = "wishlists"
    NOTIFICATIONS = "notifications"
    AUDIT_EVENTS = "audit_events"

    @classmethod
    def all(cls) -> tuple[str, ...]:
        """Return all defined collection names."""
        return (
            cls.USERS,
            cls.ROLES,
            cls.SELLERS,
            cls.SHOPS,
            cls.CATEGORIES,
            cls.PRODUCTS,
            cls.PRODUCT_VARIATIONS,
            cls.CARTS,
            cls.ORDERS,
            cls.PAYMENTS,
            cls.TRANSACTION_REFERENCES,
            cls.REVIEWS,
            cls.WISHLISTS,
            cls.NOTIFICATIONS,
            cls.AUDIT_EVENTS,
        )


def is_valid_snake_case(name: str) -> bool:
    """Verify a collection or field name follows snake_case convention."""
    return bool(SNAKE_CASE_PATTERN.match(name))


def utc_now() -> datetime:
    """Return a timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)
