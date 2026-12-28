"""DRF REST API views for persistent multi-vendor shopping cart."""

from collections import defaultdict
from decimal import Decimal

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.models import Cart, CartItem
from apps.products.models import Product

DEFAULT_DELIVERY_FEE_PER_SELLER = Decimal("50.00")
EXPRESS_DELIVERY_FEE_PER_SELLER = Decimal("120.00")
VAT_RATE = Decimal("0.15")

ACTIVE_COUPONS = {
    "WELCOME10": Decimal("0.10"),
    "JIMMA5": Decimal("0.05"),
}


def compute_coupon_discount(subtotal: Decimal, coupon_code: str) -> tuple[Decimal, str | None]:
    """Validate coupon code server-side (DB coupons first, then fallback codes)."""
    code = coupon_code.strip().upper()
    if not code:
        return Decimal("0.00"), None

    from apps.engagement.promotions_service import calculate_coupon_discount

    db_discount, db_coupon = calculate_coupon_discount(subtotal=subtotal, coupon_code=code)
    if db_coupon is not None and db_discount > Decimal("0.00"):
        return db_discount, db_coupon.code

    rate = ACTIVE_COUPONS.get(code)
    if not rate:
        return Decimal("0.00"), None
    return (subtotal * rate).quantize(Decimal("0.01")), code


def serialize_cart_payload(
    cart: Cart,
    delivery_method: str = "standard",
    coupon_code: str = "",
) -> dict:
    """Build seller-grouped cart payload with server-computed totals and stale-price flags."""
    all_items = list(
        cart.items.select_related("product", "product__shop", "product__category")
        .prefetch_related("product__images")
        .order_by("-added_at")
    )

    active_items = [i for i in all_items if not i.saved_for_later]
    saved_items = [i for i in all_items if i.saved_for_later]

    seller_buckets: dict[str, dict] = {}
    stale_price_items: list[dict] = []
    subtotal = Decimal("0.00")
    total_items = 0

    for item in active_items:
        product = item.product
        unit_price = product.price
        line_subtotal = (unit_price * item.quantity).quantize(Decimal("0.01"))
        subtotal += line_subtotal
        total_items += item.quantity

        price_changed = (
            item.unit_price_snapshot is not None
            and item.unit_price_snapshot != unit_price
        )
        if price_changed:
            stale_price_items.append(
                {
                    "productId": str(product.id),
                    "productName": product.name,
                    "previousPrice": float(item.unit_price_snapshot),
                    "currentPrice": float(unit_price),
                }
            )

        shop = product.shop
        shop_key = str(shop.id) if shop else "marketplace"
        if shop_key not in seller_buckets:
            seller_buckets[shop_key] = {
                "shopId": str(shop.id) if shop else None,
                "shopName": shop.name if shop else "ZemaMarket Direct",
                "shopSlug": shop.slug if shop else None,
                "subtotal": Decimal("0.00"),
                "items": [],
            }

        seller_buckets[shop_key]["subtotal"] += line_subtotal
        primary_img = next((img.image.url for img in product.images.all() if img.image and img.is_primary), None)
        if not primary_img and product.image:
            primary_img = product.image.url

        seller_buckets[shop_key]["items"].append(
            {
                "id": str(item.id),
                "productId": str(product.id),
                "productSlug": product.slug,
                "productName": product.name,
                "imageUrl": primary_img,
                "unitPrice": float(unit_price),
                "previousPrice": float(item.unit_price_snapshot) if price_changed else None,
                "priceChanged": price_changed,
                "quantity": item.quantity,
                "variantSku": item.variant_sku,
                "stock": product.stock,
                "isAvailable": product.is_available,
                "subtotal": float(line_subtotal),
            }
        )

    seller_groups = []
    for bucket in seller_buckets.values():
        bucket["subtotal"] = float(bucket["subtotal"].quantize(Decimal("0.01")))
        seller_groups.append(bucket)

    per_seller_fee = (
        Decimal("0.00")
        if delivery_method == "pickup"
        else (
            EXPRESS_DELIVERY_FEE_PER_SELLER
            if delivery_method == "express"
            else DEFAULT_DELIVERY_FEE_PER_SELLER
        )
    )
    delivery_fee = (per_seller_fee * len(seller_groups)).quantize(Decimal("0.01"))
    discount_amount, applied_coupon = compute_coupon_discount(subtotal, coupon_code)
    taxable = max(Decimal("0.00"), subtotal - discount_amount)
    tax_amount = (taxable * VAT_RATE).quantize(Decimal("0.01"))
    total_amount = (taxable + delivery_fee + tax_amount).quantize(Decimal("0.01"))

    saved_serialized = [
        {
            "id": str(item.id),
            "productId": str(item.product.id),
            "productSlug": item.product.slug,
            "productName": item.product.name,
            "unitPrice": float(item.product.price),
            "stock": item.product.stock,
            "isAvailable": item.product.is_available,
        }
        for item in saved_items
    ]

    return {
        "totalItems": total_items,
        "currency": "ETB",
        "deliveryMethod": delivery_method,
        "appliedCoupon": applied_coupon,
        "subtotal": float(subtotal.quantize(Decimal("0.01"))),
        "discountAmount": float(discount_amount),
        "deliveryFee": float(delivery_fee),
        "taxAmount": float(tax_amount),
        "totalAmount": float(total_amount),
        "sellerGroups": seller_groups,
        "savedForLater": saved_serialized,
        "stalePriceAlerts": stale_price_items,
    }


class CartDetailAPIView(APIView):
    """Retrieve the authenticated customer's persistent multi-vendor cart."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        cart, _ = Cart.objects.get_or_create(owner=request.user)
        delivery_method = request.query_params.get("delivery_method", "standard")
        coupon_code = request.query_params.get("coupon", "")
        return Response(serialize_cart_payload(cart, delivery_method, coupon_code))


class CartAddAPIView(APIView):
    """Add a product to cart with availability, variant, and stock validation."""

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        data = request.data or {}
        product_id = data.get("productId")
        quantity = int(data.get("quantity", 1))
        variant_sku = str(data.get("variantSku", "")).strip()

        if quantity <= 0:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "Quantity must be at least 1."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        product = get_object_or_404(Product.objects.select_for_update(), pk=product_id)
        if not product.is_available or product.stock <= 0:
            return Response(
                {"code": "OUT_OF_STOCK", "message": "This product is currently unavailable."},
                status=status.HTTP_409_CONFLICT,
            )

        cart, _ = Cart.objects.get_or_create(owner=request.user)
        item, created = CartItem.objects.select_for_update().get_or_create(
            cart=cart,
            product=product,
            defaults={
                "quantity": quantity,
                "unit_price_snapshot": product.price,
                "variant_sku": variant_sku,
                "saved_for_later": False,
            },
        )
        new_qty = quantity if created else (quantity if item.saved_for_later else item.quantity + quantity)
        if new_qty > product.stock:
            return Response(
                {
                    "code": "INSUFFICIENT_STOCK",
                    "message": f"Only {product.stock} unit(s) available for {product.name}.",
                },
                status=status.HTTP_409_CONFLICT,
            )

        item.quantity = new_qty
        item.unit_price_snapshot = product.price
        item.variant_sku = variant_sku or item.variant_sku
        item.saved_for_later = False
        item.save()
        return Response(serialize_cart_payload(cart), status=status.HTTP_200_OK)


class CartUpdateAPIView(APIView):
    """Update cart item quantity or save-for-later flag with stock validation."""

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def patch(self, request):
        data = request.data or {}
        product_id = data.get("productId")
        cart, _ = Cart.objects.get_or_create(owner=request.user)
        item = get_object_or_404(
            CartItem.objects.select_for_update(), cart=cart, product_id=product_id
        )

        if "savedForLater" in data:
            item.saved_for_later = bool(data["savedForLater"])
            item.save(update_fields=["saved_for_later", "updated_at"])
            return Response(serialize_cart_payload(cart))

        quantity = int(data.get("quantity", item.quantity))
        if quantity <= 0:
            item.delete()
            return Response(serialize_cart_payload(cart))

        product = Product.objects.select_for_update().get(pk=item.product_id)
        if not product.is_available or quantity > product.stock:
            return Response(
                {
                    "code": "INSUFFICIENT_STOCK",
                    "message": f"Only {product.stock} unit(s) available.",
                },
                status=status.HTTP_409_CONFLICT,
            )

        item.quantity = quantity
        item.unit_price_snapshot = product.price
        item.save(update_fields=["quantity", "unit_price_snapshot", "updated_at"])
        return Response(serialize_cart_payload(cart))


class CartRemoveAPIView(APIView):
    """Remove an item from the authenticated user's cart."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        product_id = (request.data or {}).get("productId")
        cart, _ = Cart.objects.get_or_create(owner=request.user)
        CartItem.objects.filter(cart=cart, product_id=product_id).delete()
        return Response(serialize_cart_payload(cart))


class CartClearAPIView(APIView):
    """Clear all active items from the authenticated user's cart."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        cart, _ = Cart.objects.get_or_create(owner=request.user)
        cart.items.filter(saved_for_later=False).delete()
        return Response(serialize_cart_payload(cart))


class CartSyncAPIView(APIView):
    """Merge guest cart items into the authenticated customer's persistent cart."""

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        items = (request.data or {}).get("items", [])
        cart, _ = Cart.objects.get_or_create(owner=request.user)
        for entry in items:
            pid = entry.get("productId")
            qty = max(1, int(entry.get("quantity", 1)))
            sku = str(entry.get("variantSku", "")).strip()
            product = Product.objects.filter(pk=pid, is_available=True, stock__gt=0).first()
            if not product:
                continue
            item, created = CartItem.objects.select_for_update().get_or_create(
                cart=cart,
                product=product,
                defaults={
                    "quantity": min(qty, product.stock),
                    "unit_price_snapshot": product.price,
                    "variant_sku": sku,
                },
            )
            if not created:
                item.quantity = min(item.quantity + qty, product.stock)
                item.unit_price_snapshot = product.price
                item.save(update_fields=["quantity", "unit_price_snapshot", "updated_at"])
        return Response(serialize_cart_payload(cart))


class CouponPreviewAPIView(APIView):
    """Server-side coupon preview without mutating orders."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data or {}
        coupon = str(data.get("couponCode", "")).strip()
        delivery_method = str(data.get("deliveryMethod", "standard")).strip()
        cart, _ = Cart.objects.get_or_create(owner=request.user)
        payload = serialize_cart_payload(cart, delivery_method=delivery_method, coupon_code=coupon)
        if coupon and not payload["appliedCoupon"]:
            return Response(
                {"code": "INVALID_COUPON", "message": "Coupon code is invalid or expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(payload)
