"""Duplicate and orphan record detection for MongoDB collections."""

from collections import Counter
from dataclasses import dataclass, field
from typing import Any

from apps.mongodb.conventions import Collections


@dataclass
class IntegrityReport:
    """Summary of duplicate keys and orphaned references in MongoDB."""

    is_clean: bool
    duplicates: dict[str, list[str]] = field(default_factory=dict)
    orphans: dict[str, list[str]] = field(default_factory=dict)


class IntegrityChecker:
    """Scans MongoDB collections for duplicate identities and orphaned foreign references."""

    def __init__(self, db: Any) -> None:
        self.db = db

    def check_all(self) -> IntegrityReport:
        duplicates: dict[str, list[str]] = {}
        orphans: dict[str, list[str]] = {}

        user_ids = {str(u["_id"]) for u in self.db[Collections.USERS].find({}, {"_id": 1})}
        cat_ids = {str(c["_id"]) for c in self.db[Collections.CATEGORIES].find({}, {"_id": 1})}
        prod_ids = {str(p["_id"]) for p in self.db[Collections.PRODUCTS].find({}, {"_id": 1})}
        order_ids = {str(o["_id"]) for o in self.db[Collections.ORDERS].find({}, {"_id": 1})}

        self._check_duplicates(Collections.USERS, "email", duplicates)
        self._check_duplicates(Collections.SHOPS, "slug", duplicates)
        self._check_duplicates(Collections.PRODUCTS, "slug", duplicates)
        self._check_duplicates(Collections.PAYMENTS, "transaction_reference", duplicates)

        self._check_orphans(Collections.SHOPS, "owner_id", user_ids, orphans)
        self._check_orphans(Collections.PRODUCTS, "category_id", cat_ids, orphans)
        self._check_orphans(Collections.ORDERS, "user_id", user_ids, orphans)
        self._check_orphans(Collections.PAYMENTS, "order_id", order_ids, orphans)
        self._check_orphans(Collections.REVIEWS, "product_id", prod_ids, orphans)

        return IntegrityReport(
            is_clean=(not duplicates and not orphans),
            duplicates=duplicates,
            orphans=orphans,
        )

    def _check_duplicates(
        self, collection: str, field_name: str, out: dict[str, list[str]]
    ) -> None:
        values = [
            str(doc[field_name])
            for doc in self.db[collection].find({}, {field_name: 1})
            if doc.get(field_name)
        ]
        dups = [val for val, count in Counter(values).items() if count > 1]
        if dups:
            out[f"{collection}.{field_name}"] = dups

    def _check_orphans(
        self,
        collection: str,
        ref_field: str,
        valid_ids: set[str],
        out: dict[str, list[str]],
    ) -> None:
        missing = [
            str(doc["_id"])
            for doc in self.db[collection].find({}, {ref_field: 1})
            if str(doc.get(ref_field, "")) not in valid_ids
        ]
        if missing:
            out[f"{collection}.{ref_field}"] = missing
