"""DRF REST API views for multi-vendor checkout, order tracking, fulfillment, and returns."""

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.api_permissions import IsSellerRole
from apps.cart.models import Cart
from apps.orders.exceptions import (
    EmptyCartError,
    InsufficientStockError,
    ProductUnavailableError,
)
from apps.orders.models import Order, OrderRequest, SellerFulfillmentGroup
from apps.orders.services import OrderService
from apps.products.models import Product


def serialize_full_order(order: Order) -> dict:
    """Serialize parent order, item snapshots, seller fulfillment groups, and requests."""
    return {
        "id": str(order.id),
        "orderNumber": order.order_number,
        "status": order.status,
        "deliveryMethod": order.delivery_method,
        "couponCode": order.coupon_code,
        "subtotalAmount": float(order.subtotal_amount),
        "discountAmount": float(order.discount_amount),
        "deliveryFee": float(order.delivery_fee),
        "taxAmount": float(order.tax_amount),
        "totalAmount": float(order.total_amount),
        "currency": order.currency,
        "shippingAddress": order.shipping_address,
        "shippingCity": order.shipping_city,
        "shippingPhone": order.shipping_phone,
        "createdAt": order.created_at.isoformat(),
        "updatedAt": order.updated_at.isoformat(),
        "items": [
            {
                "id": str(item.id),
                "productId": str(item.product_id),
                "productName": item.product_name,
                "shopId": str(item.shop_id) if item.shop_id else None,
                "shopName": item.shop.name if item.shop else "ZemaMarket Direct",
                "unitPrice": float(item.unit_price),
                "quantity": item.quantity,
                "subtotal": float(item.subtotal),
                "variantSku": item.variant_sku,
            }
            for item in order.items.select_related("shop").all()
        ],
        "fulfillmentGroups": [
            {
                "id": str(fg.id),
                "shopId": str(fg.shop_id) if fg.shop_id else None,
                "shopName": fg.shop.name if fg.shop else "ZemaMarket Direct",
                "status": fg.status,
                "subtotalAmount": float(fg.subtotal_amount),
                "deliveryFee": float(fg.delivery_fee),
                "trackingCode": fg.tracking_code,
                "updatedAt": fg.updated_at.isoformat(),
            }
            for fg in order.fulfillment_groups.select_related("shop").all()
        ],
        "requests": [
            {
                "id": str(req.id),
                "requestType": req.request_type,
                "reason": req.reason,
                "status": req.status,
                "createdAt": req.created_at.isoformat(),
            }
            for req in order.requests.all()
        ],
    }


class CheckoutAPIView(APIView):
    """Server-side multi-vendor checkout creating parent order + seller fulfillment groups."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data or {}
        shipping_address = str(data.get("shippingAddress", "")).strip()
        shipping_city = str(data.get("shippingCity", "")).strip()
        shipping_phone = str(data.get("shippingPhone", "")).strip()
        delivery_method = str(data.get("deliveryMethod", "standard")).strip()
        coupon_code = str(data.get("couponCode", "")).strip()
        idempotency_key = (
            request.headers.get("Idempotency-Key")
            or str(data.get("idempotencyKey", "")).strip()
            or None
        )

        if len(shipping_address) < 5 or len(shipping_city) < 2 or len(shipping_phone) < 7:
            return Response(
                {
                    "code": "VALIDATION_ERROR",
                    "message": "Valid shipping address, city, and phone number are required.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if delivery_method not in {"standard", "express", "pickup"}:
            delivery_method = "standard"

        cart, _ = Cart.objects.get_or_create(owner=request.user)
        try:
            order = OrderService.create_order_from_cart(
                cart=cart,
                shipping_address=shipping_address,
                shipping_city=shipping_city,
                shipping_phone=shipping_phone,
                delivery_method=delivery_method,
                coupon_code=coupon_code,
                idempotency_key=idempotency_key,
                apply_fees=True,
            )
        except EmptyCartError as exc:
            return Response(
                {"code": "EMPTY_CART", "message": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except (ProductUnavailableError, InsufficientStockError) as exc:
            return Response(
                {"code": "STOCK_CONFLICT", "message": str(exc)},
                status=status.HTTP_409_CONFLICT,
            )

        return Response(serialize_full_order(order), status=status.HTTP_201_CREATED)


class OrderDetailAPIView(APIView):
    """Customer-scoped order tracking and details."""

    permission_classes = [IsAuthenticated]

    def get(self, request, order_number: str):
        order = get_object_or_404(
            Order.objects.prefetch_related("items__shop", "fulfillment_groups__shop", "requests"),
            order_number=order_number,
            user=request.user,
        )
        return Response(serialize_full_order(order))


class OrderCancelAPIView(APIView):
    """Allow customers to cancel pending/confirmed orders and restore stock atomically."""

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, order_number: str):
        order = get_object_or_404(
            Order.objects.select_for_update(),
            order_number=order_number,
            user=request.user,
        )
        if order.status not in {Order.Status.PENDING, Order.Status.CONFIRMED}:
            return Response(
                {
                    "code": "INVALID_STATE",
                    "message": f"Cannot cancel an order in '{order.status}' state.",
                },
                status=status.HTTP_409_CONFLICT,
            )

        for item in order.items.select_related("product").order_by("product_id"):
            product = Product.objects.select_for_update().get(pk=item.product_id)
            product.stock += item.quantity
            if product.stock > 0:
                product.is_available = True
            product.save(update_fields=["stock", "is_available", "updated_at"])

        order.status = Order.Status.CANCELLED
        order.save(update_fields=["status", "updated_at"])
        order.fulfillment_groups.update(status=SellerFulfillmentGroup.Status.CANCELLED)
        return Response(serialize_full_order(order))


class OrderRequestAPIView(APIView):
    """Submit a customer return or refund request for a delivered/confirmed order."""

    permission_classes = [IsAuthenticated]

    def post(self, request, order_number: str):
        order = get_object_or_404(Order, order_number=order_number, user=request.user)
        data = request.data or {}
        req_type = str(data.get("requestType", "return")).strip().lower()
        reason = str(data.get("reason", "")).strip()

        if req_type not in {OrderRequest.RequestType.RETURN, OrderRequest.RequestType.REFUND}:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "Invalid request type."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(reason) < 5:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "Please provide a brief reason (min 5 chars)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        OrderRequest.objects.create(
            order=order,
            user=request.user,
            request_type=req_type,
            reason=reason,
        )
        return Response(serialize_full_order(order), status=status.HTTP_201_CREATED)


class SellerFulfillmentUpdateAPIView(APIView):
    """Allow a seller to accept, process, or dispatch only their own fulfillment group."""

    permission_classes = [IsSellerRole]

    @transaction.atomic
    def post(self, request, order_number: str):
        data = request.data or {}
        new_status = str(data.get("status", "")).strip().lower()
        tracking_code = str(data.get("trackingCode", "")).strip()

        allowed = {
            SellerFulfillmentGroup.Status.ACCEPTED,
            SellerFulfillmentGroup.Status.PROCESSING,
            SellerFulfillmentGroup.Status.DISPATCHED,
            SellerFulfillmentGroup.Status.DELIVERED,
        }
        if new_status not in allowed:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "Invalid fulfillment status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        group = get_object_or_404(
            SellerFulfillmentGroup.objects.select_for_update(),
            order__order_number=order_number,
            shop__owner=request.user,
        )
        group.status = new_status
        if tracking_code:
            group.tracking_code = tracking_code[:64]
        group.save(update_fields=["status", "tracking_code", "updated_at"])

        order = group.order
        statuses = set(order.fulfillment_groups.values_list("status", flat=True))
        if statuses == {SellerFulfillmentGroup.Status.DELIVERED}:
            order.status = Order.Status.DELIVERED
        elif SellerFulfillmentGroup.Status.DISPATCHED in statuses:
            order.status = Order.Status.SHIPPED
        elif SellerFulfillmentGroup.Status.PROCESSING in statuses:
            order.status = Order.Status.PROCESSING
        elif SellerFulfillmentGroup.Status.ACCEPTED in statuses and order.status == Order.Status.PENDING:
            order.status = Order.Status.CONFIRMED
        order.save(update_fields=["status", "updated_at"])

        return Response(serialize_full_order(order))


class OrderReceiptAPIView(APIView):
    """Return structured receipt summary for an authenticated customer's order."""

    permission_classes = [IsAuthenticated]

    def get(self, request, order_number: str):
        order = get_object_or_404(
            Order.objects.prefetch_related("items__shop", "fulfillment_groups__shop"),
            order_number=order_number,
            user=request.user,
        )
        payload = serialize_full_order(order)
        payload["receiptIssuedAt"] = order.created_at.isoformat()
        payload["customerEmail"] = request.user.email
        return Response(payload)
