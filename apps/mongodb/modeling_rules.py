"""Document embedding and referencing rules for MongoDB collections."""

from dataclasses import dataclass
from apps.mongodb.conventions import Collections


@dataclass(frozen=True)
class RelationshipRule:
    """Documents whether a relationship is embedded or referenced and why."""

    parent: str
    child: str
    strategy: str  # "embed" | "reference"
    rationale: str


RELATIONSHIP_RULES: tuple[RelationshipRule, ...] = (
    RelationshipRule(
        Collections.PRODUCTS,
        "images",
        "embed",
        "Bounded list of image metadata read together on every product view.",
    ),
    RelationshipRule(
        Collections.PRODUCTS,
        Collections.PRODUCT_VARIATIONS,
        "reference",
        "Variations carry independent SKU stock counters requiring atomic updates.",
    ),
    RelationshipRule(
        Collections.PRODUCTS,
        Collections.SHOPS,
        "reference",
        "Shops are owned and updated independently by sellers.",
    ),
    RelationshipRule(
        Collections.CARTS,
        "items",
        "embed",
        "Bounded per-user cart items loaded and replaced atomically with the cart.",
    ),
    RelationshipRule(
        Collections.ORDERS,
        "items",
        "embed",
        "Immutable purchase-time snapshots (price, name) must never drift.",
    ),
    RelationshipRule(
        Collections.ORDERS,
        Collections.PAYMENTS,
        "reference",
        "Payments have independent state machines, webhooks, and audit trails.",
    ),
    RelationshipRule(
        Collections.PRODUCTS,
        Collections.REVIEWS,
        "reference",
        "Unbounded growth per popular product; queried and paginated separately.",
    ),
)


def get_rule(parent: str, child: str) -> RelationshipRule | None:
    """Lookup the embedding/referencing rule for a parent-child pair."""
    for rule in RELATIONSHIP_RULES:
        if rule.parent == parent and rule.child == child:
            return rule
    return None
