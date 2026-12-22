"""Migration validation verifying count and field parity between SQLite export and MongoDB."""

from dataclasses import dataclass, field
from typing import Any

from apps.mongodb.conventions import Collections
from apps.mongodb.exporter import ExportSnapshot


@dataclass
class MigrationValidationReport:
    """Result of validating migrated MongoDB collections against ExportSnapshot."""

    passed: bool
    count_mismatches: dict[str, tuple[int, int]] = field(default_factory=dict)
    field_mismatches: list[str] = field(default_factory=list)


class MigrationValidator:
    """Validates count parity and critical field parity post-migration."""

    def __init__(self, db: Any) -> None:
        self.db = db

    def validate(self, snapshot: ExportSnapshot) -> MigrationValidationReport:
        """Compare ExportSnapshot counts and key fields against MongoDB."""
        expected_counts = {
            Collections.USERS: len(snapshot.users),
            Collections.SHOPS: len(snapshot.shops),
            Collections.CATEGORIES: len(snapshot.categories),
            Collections.PRODUCTS: len(snapshot.products),
            Collections.CARTS: len(snapshot.carts),
            Collections.ORDERS: len(snapshot.orders),
            Collections.PAYMENTS: len(snapshot.payments),
            Collections.REVIEWS: len(snapshot.reviews),
        }
        count_mismatches: dict[str, tuple[int, int]] = {}
        for col, expected in expected_counts.items():
            actual = self.db[col].count_documents({})
            if actual != expected:
                count_mismatches[col] = (expected, actual)

        field_mismatches: list[str] = []
        for u in snapshot.users:
            doc = self.db[Collections.USERS].find_one({"legacy_id": u["legacy_id"]})
            if not doc or doc.get("email") != u["email"] or doc.get("password_hash") != u["password_hash"]:
                field_mismatches.append(f"user:{u['legacy_id']}")

        for o in snapshot.orders:
            doc = self.db[Collections.ORDERS].find_one({"legacy_id": o["legacy_id"]})
            if not doc or doc.get("order_number") != o["order_number"] or doc.get("total_amount") != o["total_amount"]:
                field_mismatches.append(f"order:{o['legacy_id']}")

        for p in snapshot.payments:
            doc = self.db[Collections.PAYMENTS].find_one({"legacy_id": p["legacy_id"]})
            if not doc or doc.get("amount") != p["amount"]:
                field_mismatches.append(f"payment:{p['legacy_id']}")

        passed = not count_mismatches and not field_mismatches
        return MigrationValidationReport(
            passed=passed,
            count_mismatches=count_mismatches,
            field_mismatches=field_mismatches,
        )
