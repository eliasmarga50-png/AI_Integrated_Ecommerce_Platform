


from django.conf import settings

from .base import BasePaymentGateway


class ChapaGateway(BasePaymentGateway):
    """
    Chapa payment gateway implementation.
    """

    base_url = getattr(
        settings,
        "CHAPA_BASE_URL",
        "https://api.chapa.co",
    )

    api_key = getattr(
        settings,
        "CHAPA_SECRET_KEY",
        None,
    )

    INITIALIZE_ENDPOINT = "/v1/transaction/initialize"

    VERIFY_ENDPOINT = "/v1/transaction/verify/{tx_ref}"

    REFUND_ENDPOINT = "/v1/refund/{tx_ref}"

    def initialize_payment(self, payment):
        """
        Initialize a Chapa checkout transaction.
        """

        payload = {
            "amount": str(payment.amount),
            "currency": payment.currency,
            "email": payment.user.email,
            "first_name": payment.user.first_name,
            "last_name": payment.user.last_name,
            "tx_ref": payment.transaction_reference,
            "callback_url": settings.CHAPA_CALLBACK_URL,
            "return_url": settings.CHAPA_RETURN_URL,
            "customization": {
                "title": "ZemaMarket",
                "description": (
                    f"Payment for Order #{payment.order.order_number}"
                ),
            },
        }

        response = self.request(
            method="POST",
            endpoint=self.INITIALIZE_ENDPOINT,
            data=payload,
        )
        if response.get("success") and isinstance(response.get("data"), dict):
            inner = response["data"].get("data") or response["data"]
            if isinstance(inner, dict) and inner.get("checkout_url"):
                response["checkout_url"] = inner["checkout_url"]
        return response

    def verify_payment(
        self,
        transaction_reference,
    ):
        """
        Verify a transaction with Chapa.
        """

        endpoint = self.VERIFY_ENDPOINT.format(
            tx_ref=transaction_reference,
        )

        return self.request(
            method="GET",
            endpoint=endpoint,
        )

    def refund_payment(
        self,
        payment,
    ):
        """
        Initiate a Chapa refund for a completed transaction reference.
        """
        tx_ref = payment.transaction_reference or payment.gateway_reference
        if not tx_ref:
            raise ValueError("Chapa transaction reference is required for refund.")

        endpoint = self.REFUND_ENDPOINT.format(tx_ref=tx_ref)
        return self.request(
            method="POST",
            endpoint=endpoint,
            data={"amount": str(payment.amount)},
        )

    def normalize_verification(self, response):
        """
        Convert Chapa verification responses into
        the application's provider-independent format.

        Supports both:
        1. BasePaymentGateway responses
        2. Raw Chapa responses
        """

        # Base gateway response
        if "success" in response:
            if not response["success"]:
                return response

            data = response.get("data", {})

            # Chapa may wrap the transaction inside data.
            payment_data = data.get(
                "data",
                data,
            )

        else:
            # Raw Chapa response
            payment_data = response.get(
                "data",
                {},
            )

            if (
                not payment_data
                and response.get("status") == "success"
            ):
                payment_data = response

        return {
            "verified": (
                response.get("status") == "success"
                or payment_data.get("status") == "success"
            ),
            "transaction_reference": (
                payment_data.get("tx_ref")
            ),
            "gateway_reference": (
                payment_data.get("reference")
            ),
            "amount": payment_data.get("amount"),
            "currency": payment_data.get("currency"),
            "payment_method": payment_data.get("method"),
            "status": payment_data.get("status"),
            "raw": response,
        }
