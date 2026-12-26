


"""
Business services for the Payments app.
"""

from decimal import Decimal

from django.db import transaction

from apps.orders.models import Order

from .exceptions import (
    AmountMismatchError,
    CurrencyMismatchError,
    DuplicatePaymentError,
    InvalidPaymentStateError,
    InvalidTransactionError,
)
from .gateways.chapa import ChapaGateway
from .gateways.paypal import PayPalGateway
from .gateways.stripe import StripeGateway
from .gateways.telebirr import TelebirrGateway
from .models import (
    Payment,
    PaymentAuditEvent,
    RefundRecord,
    SellerPayoutLedger,
)


class PaymentService:
    """
    Coordinates payment processing independently
    of the underlying payment gateway.
    """

    GATEWAYS = {
        "chapa": ChapaGateway,
        "telebirr": TelebirrGateway,
        "stripe": StripeGateway,
        "paypal": PayPalGateway,
    }

    @classmethod
    def get_gateway(cls, provider):
        """
        Return the appropriate gateway instance.
        """

        gateway_class = cls.GATEWAYS.get(
            provider.lower()
        )

        if gateway_class is None:
            raise ValueError(
                f"Unsupported gateway: {provider}"
            )

        return gateway_class()

    @classmethod
    @transaction.atomic
    def initialize_payment(cls, payment):
        """
        Send payment initialization request
        to the selected gateway with row-level locking.
        """
        payment = Payment.objects.select_for_update().get(pk=payment.pk)
        if payment.status == Payment.Status.COMPLETED:
            raise InvalidPaymentStateError("Cannot initialize an already completed payment.")

        gateway = cls.get_gateway(
            payment.gateway
        )

        response = gateway.initialize_payment(
            payment
        )
        gateway_reference = (
            response.get("payment_intent_id")
            or response.get("order_id")
            or response.get("gateway_reference")
        )
        if gateway_reference:
            payment.gateway_reference = gateway_reference
            payment.status = Payment.Status.PROCESSING
            payment.save(
                update_fields=[
                    "gateway_reference",
                    "status",
                    "updated_at",
                ]
            )
        cls.record_audit_event(
            payment=payment,
            event_type="payment.initialized",
            actor=payment.user,
            gateway_reference=payment.gateway_reference or "",
            details={"gateway": payment.gateway},
        )
        return response

    @classmethod
    @transaction.atomic
    def verify_payment(cls, payment):
        """
        Verify payment with the selected gateway using row-level locking.
        """
        payment = Payment.objects.select_for_update().get(pk=payment.pk)

        gateway = cls.get_gateway(
            payment.gateway
        )
        
        verification_reference = (
            payment.gateway_reference 
            or payment.transaction_reference
        )

        verification = gateway.verify_payment(
            verification_reference
        )

        # -------------------------------------------------
        # Normalize provider response when necessary.
        # -------------------------------------------------
        #
        # A normalized response already contains "verified".
        # This is also important for tests/mocks because a
        # plain Mock pretends to have arbitrary attributes.
        #
        if not (
            isinstance(verification, dict)
            and "verified" in verification
        ):
            normalize = getattr(
                gateway,
                "normalize_verification",
                None,
            )

            if callable(normalize):
                verification = normalize(
                    verification
                )

        # -------------------------------------------------
        # Gateway verification
        # -------------------------------------------------

        if not isinstance(
            verification,
            dict,
        ):
            raise InvalidTransactionError(
                "Invalid gateway verification response."
            )

        if not verification.get(
            "verified",
            False,
        ):
            raise InvalidTransactionError(
                "Gateway verification failed."
            )

        # -------------------------------------------------
        # Validate local payment data
        # -------------------------------------------------

        cls.validate_payment(
            payment,
            verification,
        )

        # -------------------------------------------------
        # Complete payment
        # -------------------------------------------------

        cls.mark_completed(
            payment,
            gateway_reference=verification.get(
                "gateway_reference"
            ),
        )

        return verification

    @classmethod
    def validate_payment(
        cls,
        payment,
        verification,
    ):
        """
        Validate gateway response
        against local records.
        """

        amount = Decimal(
            str(
                verification["amount"]
            )
        )

        if amount != payment.amount:
            raise AmountMismatchError()

        if (
            verification["currency"]
            != payment.currency
        ):
            raise CurrencyMismatchError()

    @classmethod
    def record_audit_event(
        cls,
        *,
        payment,
        event_type,
        actor=None,
        gateway_reference="",
        details=None,
    ):
        """Create an immutable PaymentAuditEvent."""
        if getattr(payment, "pk", None) is None:
            return None
        return PaymentAuditEvent.objects.create(
            payment=payment,
            event_type=event_type,
            actor=actor,
            gateway_reference=gateway_reference or "",
            details=details or {},
        )

    @classmethod
    @transaction.atomic
    def mark_failed(cls, payment, reason="", actor=None):
        """Mark a pending/processing payment as failed and audit it."""
        payment = Payment.objects.select_for_update().get(pk=payment.pk)
        if payment.status == Payment.Status.COMPLETED:
            raise InvalidPaymentStateError("Cannot mark a completed payment as failed.")
        payment.status = Payment.Status.FAILED
        payment.save(update_fields=["status", "updated_at"])
        cls.record_audit_event(
            payment=payment,
            event_type="payment.failed",
            actor=actor,
            details={"reason": reason},
        )
        return payment

    @classmethod
    @transaction.atomic
    def mark_completed(
        cls,
        payment,
        gateway_reference=None,
    ):
        """
        Mark payment completed, confirm order, record audit event, and create seller payout ledger entries.
        """
        payment = Payment.objects.select_for_update().get(pk=payment.pk)

        if (
            payment.status
            == Payment.Status.COMPLETED
        ):
            raise InvalidPaymentStateError(
                "Payment already completed."
            )

        payment.gateway_reference = (
            gateway_reference or payment.gateway_reference
        )

        payment.status = (
            Payment.Status.COMPLETED
        )

        payment.save(
            update_fields=[
                "gateway_reference",
                "status",
                "updated_at",
            ]
        )

        order = payment.order

        if order.status == Order.Status.PENDING:
            order.status = Order.Status.CONFIRMED
            order.save(
                update_fields=["status", "updated_at"]
            )

        cls.record_audit_event(
            payment=payment,
            event_type="payment.completed",
            actor=payment.user,
            gateway_reference=payment.gateway_reference or "",
            details={"amount": str(payment.amount), "currency": payment.currency},
        )
        cls.record_seller_payouts(payment)

        return payment

    @classmethod
    def record_seller_payouts(cls, payment, commission_rate=Decimal("0.0500")):
        """Compute seller commission and net payout ledger rows for a completed payment."""
        order = payment.order
        groups = list(order.fulfillment_groups.select_related("shop").all())
        if not groups:
            return []

        entries = []
        for group in groups:
            if not group.shop:
                continue
            gross = group.subtotal_amount
            commission = (gross * commission_rate).quantize(Decimal("0.01"))
            net = (gross - commission).quantize(Decimal("0.01"))
            entry, _ = SellerPayoutLedger.objects.get_or_create(
                payment=payment,
                shop=group.shop,
                defaults={
                    "order": order,
                    "gross_amount": gross,
                    "commission_rate": commission_rate,
                    "commission_amount": commission,
                    "net_payout_amount": net,
                },
            )
            entries.append(entry)
        return entries

    @classmethod
    @transaction.atomic
    def create_payment(
        cls,
        *,
        order,
        user,
        gateway,
        idempotency_key=None,
    ):
        """
        Create a payment record idempotently using order.total_amount.
        """
        if idempotency_key:
            existing_idem = Payment.objects.filter(
                user=user, idempotency_key=idempotency_key
            ).first()
            if existing_idem:
                return existing_idem

        payment_method_map = {
            Payment.Gateway.CHAPA: Payment.PaymentMethod.MOBILE_MONEY,
            Payment.Gateway.TELEBIRR: Payment.PaymentMethod.MOBILE_MONEY,
            Payment.Gateway.STRIPE: Payment.PaymentMethod.CARD,
            Payment.Gateway.PAYPAL: Payment.PaymentMethod.CARD,
        }

        if Payment.objects.filter(order=order).exists():
            raise DuplicatePaymentError()

        payment = Payment.objects.create(
            order=order,
            user=user,
            gateway=gateway,
            amount=order.total_amount,
            currency=order.currency,
            payment_method=payment_method_map[gateway],
            idempotency_key=idempotency_key or None,
        )
        cls.record_audit_event(
            payment=payment,
            event_type="payment.created",
            actor=user,
            details={"gateway": gateway, "amount": str(payment.amount)},
        )

        return payment

    @classmethod
    def refund_payment(
        cls,
        payment,
    ):
        """
        Delegate refund processing
        to the selected gateway.
        """

        gateway = cls.get_gateway(
            payment.gateway
        )

        return gateway.refund_payment(
            payment
        )

    @classmethod
    @transaction.atomic
    def process_refund(cls, *, payment, initiated_by, reason=""):
        """Authorize, execute, audit, and reconcile a full refund."""
        payment = Payment.objects.select_for_update().get(pk=payment.pk)
        if payment.status != Payment.Status.COMPLETED:
            raise InvalidPaymentStateError("Only completed payments can be refunded.")

        gateway = cls.get_gateway(payment.gateway)
        result = gateway.refund_payment(payment)

        if not result.get("success", False):
            RefundRecord.objects.create(
                payment=payment,
                initiated_by=initiated_by,
                amount=payment.amount,
                reason=reason,
                status=RefundRecord.Status.FAILED,
            )
            return result

        refund = RefundRecord.objects.create(
            payment=payment,
            initiated_by=initiated_by,
            amount=payment.amount,
            reason=reason,
            status=RefundRecord.Status.COMPLETED,
            gateway_refund_id=str(result.get("refund_id", "")),
        )
        payment.status = Payment.Status.REFUNDED
        payment.save(update_fields=["status", "updated_at"])

        order = payment.order
        order.status = Order.Status.CANCELLED
        order.save(update_fields=["status", "updated_at"])

        SellerPayoutLedger.objects.filter(payment=payment).update(
            status=SellerPayoutLedger.Status.REVERSED
        )
        cls.record_audit_event(
            payment=payment,
            event_type="payment.refunded",
            actor=initiated_by,
            gateway_reference=refund.gateway_refund_id,
            details={"refund_id": refund.id, "reason": reason},
        )
        return {**result, "refundRecordId": str(refund.id)}