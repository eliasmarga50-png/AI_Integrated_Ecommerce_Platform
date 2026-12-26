


"""
Views for the Payments application.
"""

from django.contrib import messages
from django.contrib.auth.mixins import (
    LoginRequiredMixin,
    UserPassesTestMixin,
)
from django.http import JsonResponse
from django.shortcuts import (
    get_object_or_404,
    redirect,
    render,
)

from django.conf import settings
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt

from django.views import View
from django.views.generic import (
    CreateView,
    DetailView,
    ListView,
)

from .forms import (
    PaymentCreateForm,
    PaymentRefundForm,
)
from .models import Payment
from .services import PaymentService
from .webhooks import (
    PaymentWebhookHandler,
    payment_webhook_response,
)


class PaymentListView(
    LoginRequiredMixin,
    ListView,
):
    """
    Display the authenticated user's payments.
    """

    model = Payment
    template_name = "payments/payment_list.html"
    context_object_name = "payments"

    def get_queryset(self):
        return (
            Payment.objects
            .select_related("order")
            .filter(
                user=self.request.user
            )
            .order_by("-created_at")
        )


class PaymentDetailView(
    LoginRequiredMixin,
    DetailView,
):
    """
    Display a single payment.
    """

    model = Payment
    template_name = "payments/payment_detail.html"
    context_object_name = "payment"

    def get_queryset(self):
        return (
            Payment.objects
            .select_related("order")
            .filter(
                user=self.request.user
            )
        )


class PaymentCreateView(
    LoginRequiredMixin,
    CreateView,
):
    """
    Create a payment record.
    """

    model = Payment
    form_class = PaymentCreateForm
    template_name = "payments/payment_form.html"

    def form_valid(self, form):
        order = get_object_or_404(
            self.request.user.orders,
            pk=self.kwargs["order_id"],
        )

        payment = PaymentService.create_payment(
            order=order,
            user=self.request.user,
            gateway=form.cleaned_data[
                "gateway"
            ],
        )

        messages.success(
            self.request,
            "Payment created successfully.",
        )

        return redirect(
            "payments:checkout",
            payment_id=payment.pk,
        )


class PaymentCheckoutView(
    LoginRequiredMixin,
    View,
):
    """
    Initialize a payment with its gateway
    and redirect the customer to the gateway
    checkout page when available.
    """

    def get(self, request, payment_id):
        return self.post(request, payment_id)

    def post(self, request, payment_id):
        payment = get_object_or_404(
            Payment,
            pk=payment_id,
            user=request.user,
        )

        response = (
            PaymentService.initialize_payment(
                payment
            )
        )

        checkout_url = response.get(
            "checkout_url"
        )

        # Some gateways return the checkout URL
        # nested inside their provider response.
        if not checkout_url:
            data = response.get(
                "data",
                {},
            )

            if isinstance(data, dict):
                nested_data = data.get(
                    "data",
                    data,
                )

                if isinstance(
                    nested_data,
                    dict,
                ):
                    checkout_url = (
                        nested_data.get(
                            "checkout_url"
                        )
                    )

        if checkout_url:
            return redirect(
                checkout_url
            )

        return JsonResponse(
            response,
            status=200,
        )


class PaymentInitializeView(
    LoginRequiredMixin,
    View,
):
    """
    Initialize payment with the selected gateway.
    """

    def post(self, request, pk):
        payment = get_object_or_404(
            Payment,
            pk=pk,
            user=request.user,
        )

        response = (
            PaymentService.initialize_payment(
                payment
            )
        )

        return JsonResponse(response)


class PaymentVerifyView(
    LoginRequiredMixin,
    View,
):
    """
    Verify a payment after gateway processing.
    """

    def post(self, request, pk):
        payment = get_object_or_404(
            Payment,
            pk=pk,
            user=request.user,
        )

        verification = (
            PaymentService.verify_payment(
                payment
            )
        )

        return JsonResponse(
            verification
        )


class PaymentSuccessView(
    LoginRequiredMixin,
    View,
):
    """
    Display the successful payment page.
    """

    def get(self, request, payment_id):
        payment = get_object_or_404(
            Payment,
            pk=payment_id,
            user=request.user,
            
        )

        return render(
            request,
            "payments/payment_success.html",
            {
                "payment": payment,
            },
        )


class PaymentRefundView(
    LoginRequiredMixin,
    UserPassesTestMixin,
    View,
):
    """
    Refund a payment.

    Staff users only.
    """

    def test_func(self):
        return self.request.user.is_staff

    def post(self, request, pk):
        payment = get_object_or_404(
            Payment,
            pk=pk,
            status=Payment.Status.COMPLETED,
        )

        form = PaymentRefundForm(
            request.POST
        )

        if not form.is_valid():
            return JsonResponse(
                form.errors,
                status=400,
            )
        refund_amount=form.cleaned_data["amount"]
        
        if refund_amount != payment.amount:
        	return JsonResponse(
        	     {
        	        "errors": (
        	           "only full refunds are currently supported."
        	           )
        	     },
        	     status=400,
        	)

        result = (
            PaymentService.refund_payment(
                payment
            )
        )
        
        if result.get("success"):
        	payment.status = Payment.Status.REFUNDED
        	
        	payment.save(
        	    update_fields=[
        	       "status",
        	       "updated_at",
        	    ]
        	)

        return JsonResponse(result)


@method_decorator(csrf_exempt, name="dispatch")
class PaymentWebhookView(View):
    """
    Receive payment gateway webhooks.

    Each gateway endpoint receives its own configured
    webhook secret. Missing configuration fails closed.
    """

    http_method_names = ["post"]

    WEBHOOK_SECRETS = {
        Payment.Gateway.CHAPA: "CHAPA_WEBHOOK_SECRET",
        Payment.Gateway.TELEBIRR: "TELEBIRR_WEBHOOK_SECRET",
        Payment.Gateway.STRIPE: "STRIPE_WEBHOOK_SECRET",
        Payment.Gateway.PAYPAL: "PAYPAL_WEBHOOK_SECRET",
    }

    def post(self, request, gateway=None):
        if gateway not in self.WEBHOOK_SECRETS:
            return JsonResponse(
                {
                    "status": "error",
                    "message": "Unsupported payment gateway.",
                },
                status=400,
            )

        setting_name = self.WEBHOOK_SECRETS[gateway]
        gateway_secret = getattr(
            settings,
            setting_name,
            "",
        )

        if not gateway_secret:
            return JsonResponse(
                {
                    "status": "error",
                    "message": "Webhook configuration is unavailable.",
                },
                status=503,
            )

        handler = PaymentWebhookHandler(
            gateway=gateway,
            gateway_secret=gateway_secret,
        )

        return payment_webhook_response(
            handler,
            request,
        )