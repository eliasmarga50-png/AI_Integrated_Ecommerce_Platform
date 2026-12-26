"""DRF REST API views for delivery quotes, assignment, and shipment status updates."""

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.api_permissions import IsSellerRole
from apps.orders.delivery import ManualDeliveryProvider, calculate_delivery_quote
from apps.orders.models import DeliveryShipment, Order, SellerFulfillmentGroup


class DeliveryQuoteAPIView(APIView):
    """Calculate service-area eligibility and delivery fee for a city & method."""

    permission_classes = [AllowAny]

    def get(self, request):
        city = request.query_params.get("city", "Jimma")
        method = request.query_params.get("method", "standard")
        quote = calculate_delivery_quote(city=city, method=method)
        return Response(
            {
                "city": quote.city,
                "method": quote.method,
                "isServiceable": quote.is_serviceable,
                "fee": float(quote.fee),
                "estimatedDays": quote.estimated_days,
            }
        )


class SellerDeliveryAssignAPIView(APIView):
    """Assign a courier/delivery provider to a seller's fulfillment group and update status."""

    permission_classes = [IsSellerRole]

    @transaction.atomic
    def post(self, request, order_number: str):
        data = request.data or {}
        courier_name = str(data.get("courierName", "")).strip()
        courier_phone = str(data.get("courierPhone", "")).strip()
        shipment_status = str(data.get("status", "assigned")).strip().lower()

        if shipment_status not in {
            DeliveryShipment.Status.ASSIGNED,
            DeliveryShipment.Status.IN_TRANSIT,
            DeliveryShipment.Status.DELIVERED,
            DeliveryShipment.Status.FAILED,
        }:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "Invalid shipment status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        group = get_object_or_404(
            SellerFulfillmentGroup.objects.select_related("order", "shop"),
            order__order_number=order_number,
            shop__owner=request.user,
        )

        dispatch_info = ManualDeliveryProvider().dispatch(
            order_number=order_number,
            city=group.order.shipping_city,
            address=group.order.shipping_address,
        )
        tracking_code = str(data.get("trackingCode", "")).strip() or dispatch_info["trackingCode"]

        shipment, _ = DeliveryShipment.objects.update_or_create(
            fulfillment_group=group,
            defaults={
                "provider": "manual",
                "courier_name": courier_name[:100],
                "courier_phone": courier_phone[:20],
                "tracking_code": tracking_code[:64],
                "status": shipment_status,
            },
        )
        group.tracking_code = shipment.tracking_code
        if shipment_status == DeliveryShipment.Status.IN_TRANSIT:
            group.status = SellerFulfillmentGroup.Status.DISPATCHED
            group.order.status = Order.Status.SHIPPED
            group.order.save(update_fields=["status", "updated_at"])
        elif shipment_status == DeliveryShipment.Status.DELIVERED:
            group.status = SellerFulfillmentGroup.Status.DELIVERED
            group.order.status = Order.Status.DELIVERED
            group.order.save(update_fields=["status", "updated_at"])
        group.save(update_fields=["tracking_code", "status", "updated_at"])

        return Response(
            {
                "orderNumber": order_number,
                "provider": shipment.provider,
                "courierName": shipment.courier_name,
                "courierPhone": shipment.courier_phone,
                "trackingCode": shipment.tracking_code,
                "status": shipment.status,
            }
        )
