"""DRF REST API views for Payment initiation, verification, history, oversight, refunds, and payouts."""

from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.api_permissions import IsAdminRole, IsSellerRole
from apps.orders.models import Order
from apps.payments.exceptions import (
    DuplicatePaymentError,
    GatewayError,
    InvalidPaymentStateError,
    PaymentError,
)
from apps.payments.models import Payment, SellerPayoutLedger
from apps.payments.services import PaymentService


def serialize_payment(payment: Payment) -> dict:
    return {
        "id": str(payment.id),
        "orderNumber": payment.order.order_number,
        "amount": float(payment.amount),
        "currency": payment.currency,
        "status": payment.status,
        "gateway": payment.gateway,
        "paymentMethod": payment.payment_method,
        "transactionReference": payment.transaction_reference,
        "gatewayReference": payment.gateway_reference,
        "createdAt": payment.created_at.isoformat(),
        "updatedAt": payment.updated_at.isoformat(),
    }


class PaymentListAndInitiateAPIView(APIView):
    """GET: customer payment history. POST: idempotent payment creation + gateway initiation."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        payments = (
            Payment.objects.filter(user=request.user)
            .select_related("order")
            .order_by("-created_at")[:50]
        )
        return Response({"items": [serialize_payment(p) for p in payments]})

    def post(self, request):
        data = request.data or {}
        order_number = str(data.get("orderNumber", "")).strip()
        gateway = str(data.get("gateway", "chapa")).strip().lower()
        idempotency_key = (
            request.headers.get("Idempotency-Key")
            or str(data.get("idempotencyKey", "")).strip()
            or None
        )

        if gateway not in {
            Payment.Gateway.CHAPA,
            Payment.Gateway.TELEBIRR,
            Payment.Gateway.STRIPE,
            Payment.Gateway.PAYPAL,
        }:
            return Response(
                {"code": "VALIDATION_ERROR", "message": "Unsupported payment gateway."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order = get_object_or_404(Order, order_number=order_number, user=request.user)
        try:
            payment = PaymentService.create_payment(
                order=order,
                user=request.user,
                gateway=gateway,
                idempotency_key=idempotency_key,
            )
            gateway_response = PaymentService.initialize_payment(payment)
        except DuplicatePaymentError:
            existing = Payment.objects.get(order=order)
            return Response(
                {
                    "payment": serialize_payment(existing),
                    "gatewayResponse": {"status": existing.status, "duplicate": True},
                },
                status=status.HTTP_200_OK,
            )
        except (PaymentError, GatewayError, ValueError) as exc:
            return Response(
                {"code": "PAYMENT_INIT_ERROR", "message": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment.refresh_from_db()
        return Response(
            {"payment": serialize_payment(payment), "gatewayResponse": gateway_response},
            status=status.HTTP_201_CREATED,
        )


class PaymentVerifyAPIView(APIView):
    """Server-side payment verification & pending payment recovery."""

    permission_classes = [IsAuthenticated]

    def post(self, request, transaction_reference: str):
        payment = get_object_or_404(
            Payment.objects.select_related("order"),
            transaction_reference=transaction_reference,
            user=request.user,
        )
        if payment.status == Payment.Status.COMPLETED:
            return Response({"payment": serialize_payment(payment), "verified": True})

        try:
            verification = PaymentService.verify_payment(payment)
        except (PaymentError, GatewayError, ValueError) as exc:
            return Response(
                {"code": "VERIFICATION_FAILED", "message": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment.refresh_from_db()
        return Response({"payment": serialize_payment(payment), "verification": verification})


class AdminPaymentOversightAPIView(APIView):
    """Admin-only view of all platform payments, audit events, and payout ledgers."""

    permission_classes = [IsAdminRole]

    def get(self, request):
        payments = (
            Payment.objects.select_related("order", "user")
            .order_by("-created_at")[:100]
        )
        payouts = (
            SellerPayoutLedger.objects.select_related("shop", "order")
            .order_by("-created_at")[:100]
        )
        return Response(
            {
                "payments": [
                    {**serialize_payment(p), "customerEmail": p.user.email}
                    for p in payments
                ],
                "payouts": [
                    {
                        "id": str(entry.id),
                        "orderNumber": entry.order.order_number,
                        "shopName": entry.shop.name,
                        "grossAmount": float(entry.gross_amount),
                        "commissionAmount": float(entry.commission_amount),
                        "netPayoutAmount": float(entry.net_payout_amount),
                        "status": entry.status,
                        "createdAt": entry.created_at.isoformat(),
                    }
                    for entry in payouts
                ],
            }
        )


class AdminRefundAPIView(APIView):
    """Admin-authorized full refund endpoint with ledger reversal and audit trail."""

    permission_classes = [IsAdminRole]

    def post(self, request, transaction_reference: str):
        payment = get_object_or_404(
            Payment.objects.select_related("order"),
            transaction_reference=transaction_reference,
        )
        reason = str((request.data or {}).get("reason", "Admin initiated refund")).strip()
        try:
            result = PaymentService.process_refund(
                payment=payment,
                initiated_by=request.user,
                reason=reason,
            )
        except (InvalidPaymentStateError, GatewayError, ValueError) as exc:
            return Response(
                {"code": "REFUND_ERROR", "message": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment.refresh_from_db()
        return Response({"payment": serialize_payment(payment), "result": result})


class SellerPayoutLedgerAPIView(APIView):
    """Seller-isolated payout ledger and commission breakdown."""

    permission_classes = [IsSellerRole]

    def get(self, request):
        entries = (
            SellerPayoutLedger.objects.filter(shop__owner=request.user)
            .select_related("order", "shop")
            .order_by("-created_at")[:50]
        )
        return Response(
            {
                "items": [
                    {
                        "id": str(entry.id),
                        "orderNumber": entry.order.order_number,
                        "shopName": entry.shop.name,
                        "grossAmount": float(entry.gross_amount),
                        "commissionRate": float(entry.commission_rate),
                        "commissionAmount": float(entry.commission_amount),
                        "netPayoutAmount": float(entry.net_payout_amount),
                        "status": entry.status,
                        "createdAt": entry.created_at.isoformat(),
                    }
                    for entry in entries
                ]
            }
        )
