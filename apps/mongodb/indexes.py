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


class IndexManager:
    """Applies declarative indexes idempotently to a MongoDB database."""

    def __init__(self, specs: tuple[IndexSpec, ...] | None = None) -> None:
        self.specs = specs if specs is not None else self.all_specs()

    @staticmethod
    def all_specs() -> tuple[IndexSpec, ...]:
        """Return all registered index specifications."""
        return BASE_INDEXES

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
