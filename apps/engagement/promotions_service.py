"""
Server-side validation and redemption logic for coupons, scheduled promotions,
and flash-sale inventory.
"""

from __future__ import annotations

from decimal import Decimal

from django.db import transaction
from django.db.models import F
from django.utils import timezone

from .models import Coupon, CouponRedemption, FlashSaleItem, Promotion


class PromotionValidationError(ValueError):
    """Raised when a coupon, promotion, or flash-sale claim is invalid."""


def calculate_coupon_discount(
    *,
    subtotal: Decimal,
    coupon_code: str,
) -> tuple[Decimal, Coupon | None]:
    """
    Validate a DB-backed coupon against subtotal, schedule, expiration, and usage limits.
    Returns (discount_amount, coupon_or_none).
    """
    normalized = coupon_code.strip().upper()
    if not normalized:
        return Decimal("0.00"), None

    coupon = Coupon.objects.filter(code__iexact=normalized).first()
    if coupon is None or not coupon.is_valid_now():
        return Decimal("0.00"), None

    if subtotal < coupon.min_order_amount:
        return Decimal("0.00"), None

    if coupon.discount_type == Coupon.DiscountType.PERCENT:
        discount = (subtotal * (coupon.discount_value / Decimal("100"))).quantize(
            Decimal("0.01")
        )
    else:
        discount = min(subtotal, coupon.discount_value).quantize(Decimal("0.01"))

    return discount, coupon


@transaction.atomic
def redeem_coupon_for_user(
    *,
    user,
    coupon_code: str,
    subtotal: Decimal,
    order_number: str = "",
) -> tuple[Decimal, Coupon]:
    """Atomically validate and record coupon redemption."""
    normalized = coupon_code.strip().upper()
    coupon = Coupon.objects.select_for_update().filter(code__iexact=normalized).first()
    if coupon is None or not coupon.is_valid_now():
        raise PromotionValidationError("Coupon is invalid, expired, or exhausted.")

    if subtotal < coupon.min_order_amount:
        raise PromotionValidationError(
            f"Minimum order amount of ETB {coupon.min_order_amount} is required."
        )

    discount, _ = calculate_coupon_discount(subtotal=subtotal, coupon_code=normalized)
    if discount <= Decimal("0.00"):
        raise PromotionValidationError("Coupon discount could not be applied.")

    Coupon.objects.filter(pk=coupon.pk).update(times_used=F("times_used") + 1)
    CouponRedemption.objects.create(
        coupon=coupon,
        user=user,
        order_number=order_number,
        discount_applied=discount,
    )
    return discount, coupon


@transaction.atomic
def claim_flash_sale_stock(*, flash_item_id: int, quantity: int = 1) -> FlashSaleItem:
    """Concurrency-safe flash-sale inventory reservation."""
    if quantity < 1:
        raise PromotionValidationError("Quantity must be at least 1.")

    item = (
        FlashSaleItem.objects.select_for_update()
        .select_related("promotion", "product")
        .filter(pk=flash_item_id)
        .first()
    )
    if item is None:
        raise PromotionValidationError("Flash sale item not found.")
    if not item.promotion.is_live:
        raise PromotionValidationError("This flash sale promotion is not currently active.")
    if item.remaining_stock < quantity:
        raise PromotionValidationError("Insufficient flash-sale inventory remaining.")

    FlashSaleItem.objects.filter(pk=item.pk).update(sold_count=F("sold_count") + quantity)
    item.refresh_from_db()
    return item


def get_active_promotions_with_flash_items() -> list[dict]:
    """Return currently active, non-expired promotions and their flash-sale items."""
    now = timezone.now()
    promotions = (
        Promotion.objects.filter(
            is_active=True,
            starts_at__lte=now,
            ends_at__gte=now,
        )
        .prefetch_related("flash_items__product")
        .order_by("ends_at")
    )
    payload: list[dict] = []
    for promo in promotions:
        payload.append(
            {
                "id": promo.id,
                "title": promo.title,
                "description": promo.description,
                "discountPercent": float(promo.discount_percent),
                "startsAt": promo.starts_at.isoformat(),
                "endsAt": promo.ends_at.isoformat(),
                "flashItems": [
                    {
                        "id": fi.id,
                        "productId": fi.product_id,
                        "productName": fi.product.name,
                        "productSlug": fi.product.slug,
                        "regularPrice": float(fi.product.price),
                        "salePrice": float(fi.sale_price),
                        "remainingStock": fi.remaining_stock,
                    }
                    for fi in promo.flash_items.all()
                ],
            }
        )
    return payload
