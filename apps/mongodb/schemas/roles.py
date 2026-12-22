"""Role and RBAC permission structures for MongoDB."""

from dataclasses import dataclass, field

from apps.mongodb.schemas.base import BaseDocument

DEFAULT_ROLE_PERMISSIONS: dict[str, list[str]] = {
    "customer": [
        "catalog:read",
        "cart:manage_own",
        "orders:create_own",
        "orders:read_own",
        "reviews:manage_own",
        "wishlist:manage_own",
    ],
    "seller": [
        "catalog:read",
        "shops:manage_own",
        "products:manage_own",
        "orders:read_shop",
        "orders:fulfill_shop",
        "analytics:read_shop",
    ],
    "admin": [
        "users:manage_all",
        "sellers:verify",
        "shops:moderate_all",
        "products:moderate_all",
        "categories:manage_all",
        "orders:read_all",
        "payments:reconcile",
        "analytics:read_platform",
    ],
}


@dataclass
class RolePermissionDocument(BaseDocument):
    """Represents a role definition in the `roles` collection."""

    role_name: str = "customer"
    description: str = ""
    permissions: list[str] = field(default_factory=list)
    is_system_role: bool = True
