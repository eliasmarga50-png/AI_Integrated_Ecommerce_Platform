"""DRF API views for Customer, Seller, and Administrator dashboards with strict RBAC."""

from django.db.models import Avg, Count, Sum
from django.shortcuts import get_object_or_404
from django.utils.text import slugify
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.api_permissions import IsAdminRole, IsSellerRole
from apps.accounts.api_views import serialize_user
from apps.accounts.models import User
from apps.orders.models import Order
from apps.payments.models import Payment
from apps.products.models import Category, Product
from apps.reviews.models import Review
from apps.shops.models import Shop


def _serialize_order(order: Order) -> dict:
    return {
        "id": str(order.id),
        "orderNumber": order.order_number,
        "status": order.status,
        "totalAmount": float(order.total_amount),
        "currency": order.currency,
        "shippingAddress": order.shipping_address,
        "shippingCity": order.shipping_city,
        "shippingPhone": order.shipping_phone,
        "createdAt": order.created_at.isoformat(),
        "items": [
            {
                "id": str(item.id),
                "productName": item.product_name,
                "unitPrice": float(item.unit_price),
                "quantity": item.quantity,
                "subtotal": float(item.subtotal),
            }
            for item in order.items.all()
        ],
    }


class CustomerDashboardAPIView(APIView):
    """Customer-scoped dashboard summary (orders and reviews)."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = (
            Order.objects.filter(user=request.user)
            .prefetch_related("items")
            .order_by("-created_at")[:20]
        )
        reviews = (
            Review.objects.filter(user=request.user)
            .select_related("product")
            .order_by("-created_at")[:20]
        )
        return Response(
            {
                "profile": serialize_user(request.user),
                "orders": [_serialize_order(o) for o in orders],
                "reviews": [
                    {
                        "id": str(r.id),
                        "productName": r.product.name,
                        "productSlug": r.product.slug,
                        "rating": r.rating,
                        "title": r.title,
                        "comment": r.comment,
                        "createdAt": r.created_at.isoformat(),
                    }
                    for r in reviews
                ],
            }
        )


class CustomerOrderDetailAPIView(APIView):
    """Customer-isolated order detail endpoint."""

    permission_classes = [IsAuthenticated]

    def get(self, request, order_number: str):
        order = get_object_or_404(
            Order.objects.prefetch_related("items"),
            order_number=order_number,
            user=request.user,
        )
        return Response(_serialize_order(order))
