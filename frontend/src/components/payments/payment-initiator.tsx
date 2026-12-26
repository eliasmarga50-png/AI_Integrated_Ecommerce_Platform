"use client";

import { useState } from "react";
import { CreditCard, ShieldCheck } from "lucide-react";
import type { PaymentGatewayCode, PaymentView } from "@/types";
import { initiatePaymentApi, verifyPaymentApi } from "@/lib/api/payments";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NotificationBanner } from "@/components/feedback/notification-banner";

const GATEWAY_OPTIONS: Array<{ code: PaymentGatewayCode; label: string; subtitle: string }> = [
  { code: "chapa", label: "Chapa", subtitle: "Telebirr, CBE Birr, Cards (ETB)" },
  { code: "telebirr", label: "Telebirr Direct", subtitle: "Ethio Telecom Mobile Money" },
  { code: "stripe", label: "Stripe", subtitle: "International Cards" },
  { code: "paypal", label: "PayPal", subtitle: "PayPal Wallet" },
];

export function PaymentInitiator({
  orderNumber,
  orderStatus,
  onVerified,
}: {
  orderNumber: string;
  orderStatus: string;
  onVerified?: () => void;
}) {
  const [gateway, setGateway] = useState<PaymentGatewayCode>("chapa");
  const [payment, setPayment] = useState<PaymentView | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (orderStatus === "cancelled") return null;

  const handlePay = async () => {
    setLoading(true);
    setError(null);
    setStatusMsg(null);
    try {
      const idemKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? `pay-${crypto.randomUUID()}`
          : `pay-${orderNumber}-${gateway}`;
      const res = await initiatePaymentApi({
        orderNumber,
        gateway,
        idempotencyKey: idemKey,
      });
      setPayment(res.payment);
      const url = res.gatewayResponse?.checkout_url;
      if (typeof url === "string" && url) {
        setCheckoutUrl(url);
      }
      setStatusMsg(
        `Payment initialized (${res.payment.transactionReference}). Complete payment with provider and verify below.`
      );
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!payment) return;
    setLoading(true);
    setError(null);
    try {
      const res = await verifyPaymentApi(payment.transactionReference);
      setPayment(res.payment);
      setStatusMsg(`Payment status: ${res.payment.status}`);
      if (res.payment.status === "completed") {
        onVerified?.();
      }
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="payment-init-heading"
      className="rounded-xl border border-border bg-surface p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 id="payment-init-heading" className="flex items-center gap-2 text-base font-semibold">
          <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Payment</span>
        </h2>
        {payment ? <Badge variant="primary">{payment.status}</Badge> : null}
      </div>

      {error ? <NotificationBanner variant="error" title="Payment error" message={error} /> : null}
      {statusMsg ? <NotificationBanner variant="info" title="Payment update" message={statusMsg} /> : null}

      <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Payment gateway">
        {GATEWAY_OPTIONS.map((opt) => (
          <button
            key={opt.code}
            type="button"
            role="radio"
            aria-checked={gateway === opt.code}
            onClick={() => setGateway(opt.code)}
            className={`rounded-lg border p-3 text-left text-xs transition-colors ${
              gateway === opt.code
                ? "border-primary bg-teal-50/60"
                : "border-border bg-surface hover:bg-surface-muted"
            }`}
          >
            <p className="font-semibold text-foreground">{opt.label}</p>
            <p className="text-muted-foreground">{opt.subtitle}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void handlePay()} isLoading={loading}>
          Pay with {GATEWAY_OPTIONS.find((g) => g.code === gateway)?.label}
        </Button>

        {checkoutUrl ? (
          <a
            href={checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center rounded-md border border-primary px-4 py-2 text-xs font-semibold text-primary hover:bg-teal-50"
          >
            Open Gateway Checkout →
          </a>
        ) : null}

        {payment && payment.status !== "completed" ? (
          <Button variant="outline" onClick={() => void handleVerify()} isLoading={loading}>
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Verify Payment Status</span>
          </Button>
        ) : null}
      </div>
    </section>
  );
}
