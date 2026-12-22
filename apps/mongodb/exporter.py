"""SQLite/Django ORM data exporter for MongoDB migration."""

from dataclasses import dataclass
import json
from pathlib import Path
from typing import Any

from apps.accounts.models import User
from apps.cart.models import Cart, CartItem
from apps.orders.models import Order, OrderItem
from apps.payments.models import Payment
from apps.products.models import Category, Product, ProductImage
from apps.reviews.models import Review
from apps.shops.models import Shop


@dataclass(frozen=True)
class ExportSnapshot:
    """In-memory representation of exported relational records."""

    users: list[dict[str, Any]]
    shops: list[dict[str, Any]]
    categories: list[dict[str, Any]]
    products: list[dict[str, Any]]
    product_images: list[dict[str, Any]]
    carts: list[dict[str, Any]]
    cart_items: list[dict[str, Any]]
    orders: list[dict[str, Any]]
    order_items: list[dict[str, Any]]
    payments: list[dict[str, Any]]
    reviews: list[dict[str, Any]]

    def counts(self) -> dict[str, int]:
        return {
            "users": len(self.users),
            "shops": len(self.shops),
            "categories": len(self.categories),
            "products": len(self.products),
            "product_images": len(self.product_images),
            "carts": len(self.carts),
            "cart_items": len(self.cart_items),
            "orders": len(self.orders),
            "order_items": len(self.order_items),
            "payments": len(self.payments),
            "reviews": len(self.reviews),
        }


class SQLiteExporter:
    """Exports existing Django ORM records into migration-ready dictionaries."""

    def export_all(self) -> ExportSnapshot:
        """Read all marketplace records from the active Django database."""
        return ExportSnapshot(
            users=[
                {
                    "legacy_id": u.id,
                    "username": u.username,
                    "email": u.email.lower(),
                    "password_hash": u.password,
                    "first_name": u.first_name,
                    "last_name": u.last_name,
                    "phone_number": u.phone_number,
                    "role": u.role,
                    "is_verified": u.is_verified,
                    "is_active": u.is_active,
                    "is_staff": u.is_staff,
                    "is_superuser": u.is_superuser,
                    "created_at": u.created_at.isoformat(),
                    "updated_at": u.updated_at.isoformat(),
                }
                for u in User.objects.all().order_by("id")
            ],
            shops=[
                {
                    "legacy_id": s.id,
                    "owner_legacy_id": s.owner_id,
                    "name": s.name,
                    "slug": s.slug,
                    "description": s.description,
                    "is_active": s.is_active,
                    "created_at": s.created_at.isoformat(),
                    "updated_at": s.updated_at.isoformat(),
                }
                for s in Shop.objects.all().order_by("id")
            ],
            categories=[
                {
                    "legacy_id": c.id,
                    "name": c.name,
                    "slug": c.slug,
                    "description": c.description,
                    "created_at": c.created_at.isoformat(),
                    "updated_at": c.updated_at.isoformat(),
                }
                for c in Category.objects.all().order_by("id")
            ],
            products=[
                {
                    "legacy_id": p.id,
                    "category_legacy_id": p.category_id,
                    "shop_legacy_id": p.shop_id,
                    "name": p.name,
                    "slug": p.slug,
                    "description": p.description,
                    "price": str(p.price),
                    "stock": p.stock,
                    "is_available": p.is_available,
                    "created_at": p.created_at.isoformat(),
                    "updated_at": p.updated_at.isoformat(),
                }
                for p in Product.objects.all().order_by("id")
            ],
            product_images=[
                {
                    "legacy_id": img.id,
                    "product_legacy_id": img.product_id,
                    "url": img.image.name if img.image else "",
                    "is_primary": img.is_primary,
                }
                for img in ProductImage.objects.all().order_by("id")
            ],
            carts=[
                {
                    "legacy_id": c.id,
                    "owner_legacy_id": c.owner_id,
                    "created_at": c.created_at.isoformat(),
                    "updated_at": c.updated_at.isoformat(),
                }
                for c in Cart.objects.all().order_by("id")
            ],
            cart_items=[
                {
                    "legacy_id": ci.id,
                    "cart_legacy_id": ci.cart_id,
                    "product_legacy_id": ci.product_id,
                    "quantity": ci.quantity,
                }
                for ci in CartItem.objects.all().order_by("id")
            ],
            orders=[
                {
                    "legacy_id": o.id,
                    "user_legacy_id": o.user_id,
                    "order_number": o.order_number,
                    "status": o.status,
                    "total_amount": str(o.total_amount),
                    "currency": o.currency,
                    "shipping_address": o.shipping_address,
                    "shipping_city": o.shipping_city,
                    "shipping_phone": o.shipping_phone,
                    "created_at": o.created_at.isoformat(),
                    "updated_at": o.updated_at.isoformat(),
                }
                for o in Order.objects.all().order_by("id")
            ],
            order_items=[
                {
                    "legacy_id": oi.id,
                    "order_legacy_id": oi.order_id,
                    "product_legacy_id": oi.product_id,
                    "product_name": oi.product_name,
                    "unit_price": str(oi.unit_price),
                    "quantity": oi.quantity,
                    "subtotal": str(oi.subtotal),
                }
                for oi in OrderItem.objects.all().order_by("id")
            ],
            payments=[
                {
                    "legacy_id": p.id,
                    "user_legacy_id": p.user_id,
                    "order_legacy_id": p.order_id,
                    "amount": str(p.amount),
                    "currency": p.currency,
                    "status": p.status,
                    "gateway": p.gateway,
                    "payment_method": p.payment_method,
                    "transaction_reference": p.transaction_reference or "",
                    "gateway_reference": p.gateway_reference,
                    "created_at": p.created_at.isoformat(),
                    "updated_at": p.updated_at.isoformat(),
                }
                for p in Payment.objects.all().order_by("id")
            ],
            reviews=[
                {
                    "legacy_id": r.id,
                    "user_legacy_id": r.user_id,
                    "product_legacy_id": r.product_id,
                    "rating": r.rating,
                    "title": r.title,
                    "comment": r.comment,
                    "is_edited": r.is_edited,
                    "created_at": r.created_at.isoformat(),
                    "updated_at": r.updated_at.isoformat(),
                }
                for r in Review.objects.all().order_by("id")
            ],
        )

    def export_to_file(self, output_path: Path) -> ExportSnapshot:
        """Export all records and persist them to a JSON file."""
        snapshot = self.export_all()
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(
            json.dumps(snapshot.__dict__, indent=2), encoding="utf-8"
        )
        return snapshot
