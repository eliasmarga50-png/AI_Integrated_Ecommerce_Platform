"use client";

import { useState, type FormEvent } from "react";
import { verifyPaymentApi } from "@/lib/api/payments";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import type { PaymentView } from "@/types";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export default function VerifyPaymentPage() {
  const [txRef, setTxRef] = useState("");
  const [payment, setPayment] = useState<PaymentView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setPayment(null);
    try {
      const res = await verifyPaymentApi(txRef.trim());
      setPayment(res.payment);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <main className="marketplace-container flex flex-1 items-center justify-center py-10">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Verify &amp; Recover Pending Payment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error ? <NotificationBanner variant="error" title="Verification failed" message={error} /> : null}
            {payment ? (
              <NotificationBanner
                variant={payment.status === "completed" ? "success" : "info"}
                title={`Status: ${payment.status}`}
                message={`Order ${payment.orderNumber} (${payment.transactionReference}) verified via ${payment.gateway}.`}
              />
            ) : null}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
              <FormField id="tx-ref" label="Transaction Reference" required>
                <Input
                  id="tx-ref"
                  required
                  placeholder="PAY-..."
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                />
              </FormField>
              <Button type="submit" isLoading={loading} className="w-full">
                Verify with Provider
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </ProtectedRoute>
  );
}
