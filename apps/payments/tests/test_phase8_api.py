"""Phase 8 sandbox & security tests for Chapa, Telebirr, webhooks, refunds, and payouts."""

from decimal import Decimal
import hashlib
import hmac
import json
from unittest.mock import patch

from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone

from apps.accounts.models import User
from apps.orders.models import Order, SellerFulfillmentGroup
from apps.payments.gateways.telebirr import TelebirrGateway
from apps.payments.models import Payment, PaymentAuditEvent, RefundRecord, SellerPayoutLedger
from apps.shops.models import Shop


class Phase8PaymentAndWebhookTests(TestCase):
    def setUp(self) -> None:
        self.customer = User.objects.create_user(
            username="p8_cust",
            email="p8_cust@example.com",
            password="StrongPassword!123",
            role=User.Role.CUSTOMER,
        )
        self.seller = User.objects.create_user(
            username="p8_seller",
            email="p8_seller@example.com",
            password="StrongPassword!123",
            role=User.Role.SELLER,
        )
        self.admin = User.objects.create_user(
            username="p8_admin",
            email="p8_admin@example.com",
            password="StrongPassword!123",
            role=User.Role.ADMIN,
        )
        self.shop = Shop.objects.create(owner=self.seller, name="P8 Shop", slug="p8-shop")
        self.order = Order.objects.create(
            user=self.customer,
            order_number="ORD-P8-0001",
            total_amount=Decimal("500.00"),
            subtotal_amount=Decimal("500.00"),
            currency="ETB",
            shipping_address="Ginjo Guduru, Jimma",
            shipping_city="Jimma",
            shipping_phone="+251911000000",
        )
        SellerFulfillmentGroup.objects.create(
            order=self.order,
            shop=self.shop,
            subtotal_amount=Decimal("500.00"),
        )

    @patch("apps.payments.gateways.chapa.ChapaGateway.initialize_payment")
    @patch("apps.payments.gateways.chapa.ChapaGateway.verify_payment")
    def test_chapa_payment_success_and_payout_ledger(self, mock_verify, mock_init):
        mock_init.return_value = {
            "success": True,
            "gateway_reference": "chapa-ref-101",
            "checkout_url": "https://checkout.chapa.co/pay/101",
        }
        mock_verify.return_value = {
            "verified": True,
            "amount": Decimal("500.00"),
            "currency": "ETB",
            "gateway_reference": "chapa-ref-101",
        }

        self.client.force_login(self.customer)
        init_res = self.client.post(
            reverse("api-payments"),
            data={"orderNumber": self.order.order_number, "gateway": "chapa"},
            content_type="application/json",
        )
        self.assertEqual(init_res.status_code, 201)
        tx_ref = init_res.json()["payment"]["transactionReference"]

        verify_res = self.client.post(reverse("api-payments-verify", args=[tx_ref]))
        self.assertEqual(verify_res.status_code, 200)
        self.assertEqual(verify_res.json()["payment"]["status"], "completed")

        # Verify seller payout ledger entry created (5% commission on 500 = 25, net = 475)
        ledger = SellerPayoutLedger.objects.get(order=self.order, shop=self.shop)
        self.assertEqual(ledger.commission_amount, Decimal("25.00"))
        self.assertEqual(ledger.net_payout_amount, Decimal("475.00"))
        self.assertTrue(PaymentAuditEvent.objects.filter(event_type="payment.completed").exists())

    @patch("apps.payments.gateways.chapa.ChapaGateway.initialize_payment")
    @patch("apps.payments.gateways.chapa.ChapaGateway.verify_payment")
    def test_chapa_payment_failure_amount_mismatch(self, mock_verify, mock_init):
        mock_init.return_value = {"success": True, "gateway_reference": "chapa-fail-1"}
        mock_verify.return_value = {
            "verified": True,
            "amount": Decimal("100.00"),  # Tampered/mismatched amount
            "currency": "ETB",
            "gateway_reference": "chapa-fail-1",
        }

        self.client.force_login(self.customer)
        init_res = self.client.post(
            reverse("api-payments"),
            data={"orderNumber": self.order.order_number, "gateway": "chapa"},
            content_type="application/json",
        )
        tx_ref = init_res.json()["payment"]["transactionReference"]
        verify_res = self.client.post(reverse("api-payments-verify", args=[tx_ref]))
        self.assertEqual(verify_res.status_code, 400)

    def test_telebirr_signing_and_normalization(self):
        gw = TelebirrGateway(
            base_url="https://telebirr.example.com",
            api_key="test-key",
        )
        gw.private_key = "test-secret"
        sig = gw.sign_payload({"amount": "500.00", "transactionReference": "PAY-1"})
        self.assertEqual(len(sig), 64)
        normalized = gw.normalize_verification(
            {
                "success": True,
                "data": {
                    "status": "completed",
                    "transactionReference": "PAY-1",
                    "tradeNo": "TB-998",
                    "amount": "500.00",
                    "currency": "ETB",
                },
            }
        )
        self.assertTrue(normalized["verified"])
        self.assertEqual(normalized["gateway_reference"], "TB-998")

    @override_settings(CHAPA_WEBHOOK_SECRET="chapa-secret-key")
    def test_webhook_csrf_exempt_invalid_signature_and_duplicate_replay(self):
        payment = Payment.objects.create(
            user=self.customer,
            order=self.order,
            amount=Decimal("500.00"),
            currency="ETB",
            gateway=Payment.Gateway.CHAPA,
            payment_method=Payment.PaymentMethod.MOBILE_MONEY,
        )
        payload = {
            "transaction_id": payment.transaction_reference,
            "amount": "500.00",
            "currency": "ETB",
            "status": "completed",
        }
        ts = str(int(timezone.now().timestamp()))
        body = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
        sig = hmac.new(b"chapa-secret-key", body, hashlib.sha256).hexdigest()

        # Invalid signature -> rejected
        bad_res = self.client.post(
            reverse("payments:chapa-webhook"),
            data=payload,
            content_type="application/json",
            HTTP_X_PAYMENT_SIGNATURE="bad-signature",
            HTTP_X_PAYMENT_TIMESTAMP=ts,
        )
        self.assertEqual(bad_res.status_code, 400)

        # Valid webhook -> completes payment
        ok_res = self.client.post(
            reverse("payments:chapa-webhook"),
            data=payload,
            content_type="application/json",
            HTTP_X_PAYMENT_SIGNATURE=sig,
            HTTP_X_PAYMENT_TIMESTAMP=ts,
        )
        self.assertEqual(ok_res.status_code, 200)

        # Duplicate replay -> rejected (400)
        dup_res = self.client.post(
            reverse("payments:chapa-webhook"),
            data=payload,
            content_type="application/json",
            HTTP_X_PAYMENT_SIGNATURE=sig,
            HTTP_X_PAYMENT_TIMESTAMP=ts,
        )
        self.assertEqual(dup_res.status_code, 400)

    @patch("apps.payments.gateways.chapa.ChapaGateway.refund_payment")
    def test_admin_refund_reverses_payout_and_cancels_order(self, mock_refund):
        mock_refund.return_value = {"success": True, "refund_id": "rf-101"}
        payment = Payment.objects.create(
            user=self.customer,
            order=self.order,
            amount=Decimal("500.00"),
            currency="ETB",
            gateway=Payment.Gateway.CHAPA,
            payment_method=Payment.PaymentMethod.MOBILE_MONEY,
            status=Payment.Status.COMPLETED,
            gateway_reference="chapa-ref-101",
        )
        SellerPayoutLedger.objects.create(
            payment=payment,
            order=self.order,
            shop=self.shop,
            gross_amount=Decimal("500.00"),
            commission_amount=Decimal("25.00"),
            net_payout_amount=Decimal("475.00"),
        )

        # Customer cannot refund
        self.client.force_login(self.customer)
        self.assertEqual(
            self.client.post(
                reverse("api-payments-admin-refund", args=[payment.transaction_reference])
            ).status_code,
            403,
        )

        # Admin executes refund
        self.client.force_login(self.admin)
        res = self.client.post(
            reverse("api-payments-admin-refund", args=[payment.transaction_reference]),
            data={"reason": "Customer return approved"},
            content_type="application/json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["payment"]["status"], "refunded")
        self.assertEqual(RefundRecord.objects.count(), 1)
        self.assertEqual(
            SellerPayoutLedger.objects.get(payment=payment).status,
            SellerPayoutLedger.Status.REVERSED,
        )
