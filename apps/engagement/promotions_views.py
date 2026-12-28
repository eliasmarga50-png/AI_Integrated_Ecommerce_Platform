"""
DRF API views for Coupons, Scheduled Promotions, Flash Sales,
Loyalty Points, and Referral Codes.
"""

from __future__ import annotations

from decimal import Decimal, InvalidOperation

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.api_permissions import IsSellerRole
from apps.products.models import Product
from apps.shops.models import Shop
from .loyalty_service import (
    LoyaltyValidationError,
    get_or_create_loyalty_account,
    get_or_create_referral_code,
    redeem_loyalty_points,
    redeem_referral_code,
)
from .models import Coupon, FlashSaleItem, Promotion
from .promotions_service import (
    PromotionValidationError,
    claim_flash_sale_stock,
    get_active_promotions_with_flash_items,
    redeem_coupon_for_user,
)


class CouponListCreateAPIView(APIView):
    """List valid coupons or allow sellers/admins to create a coupon."""

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated()]

    def get(self, request):
        coupons = [c for c in Coupon.objects.filter(is_active=True)[:30] if c.is_valid_now()]
        return Response(
            {
                "items": [
                    {
                        "id": c.id,
                        "code": c.code,
                        "discountType": c.discount_type,
                        "discountValue": float(c.discount_value),
                        "minOrderAmount": float(c.min_order_amount),
                        "expiresAt": c.expires_at.isoformat() if c.expires_at else None,
                    }
                    for c in coupons
                ]
            }
        )

    def post(self, request):
        if not (request.user.is_seller() or request.user.is_admin() or request.user.is_superuser):
            return Response(
                {"detail": "Only sellers or administrators can create coupons."},
                status=status.HTTP_403_FORBIDDEN,
            )

        data = request.data or {}
        code = str(data.get("code") or "").strip().upper()
        if len(code) < 3:
            return Response(
                {"detail": "Coupon code must be at least 3 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            discount_value = Decimal(str(data.get("discountValue") or "0"))
            min_order_amount = Decimal(str(data.get("minOrderAmount") or "0"))
        except (InvalidOperation, ValueError):
            return Response(
                {"detail": "Invalid discount or minimum order amount."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        discount_type = str(data.get("discountType") or Coupon.DiscountType.PERCENT)
        if discount_type not in {Coupon.DiscountType.PERCENT, Coupon.DiscountType.FIXED}:
            discount_type = Coupon.DiscountType.PERCENT

        shop = Shop.objects.filter(owner=request.user).first() if request.user.is_seller() else None
        max_uses = max(0, int(data.get("maxUses") or 0))
        expires_hours = data.get("expiresInHours")
        expires_at = (
            timezone.now() + timezone.timedelta(hours=int(expires_hours))
            if expires_hours
            else None
        )

        coupon = Coupon.objects.create(
            code=code,
            discount_type=discount_type,
            discount_value=discount_value,
            min_order_amount=min_order_amount,
            max_uses=max_uses,
            shop=shop,
            expires_at=expires_at,
        )
        return Response(
            {
                "id": coupon.id,
                "code": coupon.code,
                "discountType": coupon.discount_type,
                "discountValue": float(coupon.discount_value),
            },
            status=status.HTTP_201_CREATED,
        )


class CouponRedeemAPIView(APIView):
    """Redeem a coupon against an order subtotal on the backend."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data or {}
        code = str(data.get("code") or "").strip()
        order_number = str(data.get("orderNumber") or "").strip()
        try:
            subtotal = Decimal(str(data.get("subtotal") or "0"))
        except (InvalidOperation, ValueError):
            return Response(
                {"detail": "Valid subtotal is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            discount, coupon = redeem_coupon_for_user(
                user=request.user,
                coupon_code=code,
                subtotal=subtotal,
                order_number=order_number,
            )
        except PromotionValidationError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(
            {
                "code": coupon.code,
                "discountApplied": float(discount),
                "finalSubtotal": float(max(Decimal("0.00"), subtotal - discount)),
            }
        )


class PromotionsListCreateAPIView(APIView):
    """List live promotions with flash-sale items, or create a seller/admin campaign."""

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsSellerRole()]

    def get(self, request):
        return Response({"items": get_active_promotions_with_flash_items()})

    def post(self, request):
        data = request.data or {}
        title = str(data.get("title") or "").strip()
        if len(title) < 3:
            return Response(
                {"detail": "Promotion title is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        shop = get_object_or_404(Shop, owner=request.user)
        now = timezone.now()
        duration_hours = max(1, int(data.get("durationHours") or 24))
        discount_percent = Decimal(str(data.get("discountPercent") or "10"))
        promo = Promotion.objects.create(
            title=title,
            description=str(data.get("description") or "").strip(),
            shop=shop,
            discount_percent=discount_percent,
            starts_at=now,
            ends_at=now + timezone.timedelta(hours=duration_hours),
        )

        product_id = data.get("productId")
        if product_id:
            product = get_object_or_404(Product, pk=product_id, shop=shop)
            sale_price = (product.price * (Decimal("1") - discount_percent / Decimal("100"))).quantize(
                Decimal("0.01")
            )
            FlashSaleItem.objects.create(
                promotion=promo,
                product=product,
                sale_price=sale_price,
                allocated_stock=max(1, int(data.get("allocatedStock") or 5)),
            )

        return Response(
            {"id": promo.id, "title": promo.title, "endsAt": promo.ends_at.isoformat()},
            status=status.HTTP_201_CREATED,
        )


class FlashSaleClaimAPIView(APIView):
    """Reserve flash-sale inventory safely."""

    permission_classes = [IsAuthenticated]

    def post(self, request, flash_item_id: int):
        quantity = int((request.data or {}).get("quantity") or 1)
        try:
            item = claim_flash_sale_stock(flash_item_id=flash_item_id, quantity=quantity)
        except PromotionValidationError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            {
                "flashItemId": item.id,
                "productId": item.product_id,
                "salePrice": float(item.sale_price),
                "remainingStock": item.remaining_stock,
            }
        )


class LoyaltySummaryAndRedeemAPIView(APIView):
    """Get loyalty points balance/ledger or redeem points for ETB discount."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        account = get_or_create_loyalty_account(request.user)
        txs = account.transactions.order_by("-created_at")[:20]
        return Response(
            {
                "pointsBalance": account.points_balance,
                "lifetimeEarned": account.lifetime_earned,
                "transactions": [
                    {
                        "id": tx.id,
                        "type": tx.tx_type,
                        "points": tx.points,
                        "reason": tx.reason,
                        "createdAt": tx.created_at.isoformat(),
                    }
                    for tx in txs
                ],
            }
        )

    def post(self, request):
        points = int((request.data or {}).get("points") or 0)
        try:
            account, etb_value = redeem_loyalty_points(user=request.user, points=points)
        except LoyaltyValidationError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            {
                "pointsBalance": account.points_balance,
                "redeemedPoints": points,
                "discountEtb": float(etb_value),
            }
        )


class ReferralAPIView(APIView):
    """Retrieve user's referral code or redeem someone else's referral code."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        ref = get_or_create_referral_code(request.user)
        return Response(
            {
                "code": ref.code,
                "redemptionsCount": ref.redemptions.count(),
            }
        )

    def post(self, request):
        code = str((request.data or {}).get("code") or "").strip()
        try:
            redemption = redeem_referral_code(user=request.user, code=code)
        except LoyaltyValidationError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            {
                "redeemedCode": redemption.referral_code.code,
                "bonusPointsAwarded": redemption.bonus_awarded_points,
            },
            status=status.HTTP_201_CREATED,
        )
