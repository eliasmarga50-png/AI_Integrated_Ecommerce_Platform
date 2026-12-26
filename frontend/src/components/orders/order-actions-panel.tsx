"use client";

import { useState, type FormEvent } from "react";
import { cancelOrderApi, submitOrderRequestApi } from "@/lib/api/cart";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import type { FullOrderPayload } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export function OrderActionsPanel({
  order,
  onUpdated,
}: {
  order: FullOrderPayload;
  onUpdated: (next: FullOrderPayload) => void;
}) {
  const [requestType, setRequestType] = useState<"return" | "refund">("return");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const canCancel = order.status === "pending" || order.status === "confirmed";

  const handleCancel = async () => {
    setLoading(true);
    setError(null);
    try {
      const updated = await cancelOrderApi(order.orderNumber);
      onUpdated(updated);
      setMessage("Order cancelled and stock restored.");
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const updated = await submitOrderRequestApi(order.orderNumber, requestType, reason);
      onUpdated(updated);
      setReason("");
      setMessage(`${requestType === "return" ? "Return" : "Refund"} request submitted.`);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="order-actions-heading" className="rounded-xl border border-border bg-surface p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="order-actions-heading" className="text-base font-semibold">
          Order Cancellation, Returns &amp; Refunds
        </h2>
        {canCancel ? (
          <Button variant="danger" size="sm" isLoading={loading} onClick={() => void handleCancel()}>
            Cancel Order
          </Button>
        ) : null}
      </div>

      {error ? <NotificationBanner variant="error" title="Action failed" message={error} /> : null}
      {message ? <NotificationBanner variant="success" title="Updated" message={message} /> : null}

      <form onSubmit={(e) => void handleRequest(e)} className="flex flex-wrap gap-2">
        <select
          aria-label="Request type"
          value={requestType}
          onChange={(e) => setRequestType(e.target.value as "return" | "refund")}
          className="h-10 rounded-md border border-border bg-surface px-3 text-sm"
        >
          <option value="return">Return Request</option>
          <option value="refund">Refund Request</option>
        </select>
        <Input
          aria-label="Reason for return or refund"
          placeholder="Describe issue or reason..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="flex-1 min-w-[200px]"
        />
        <Button type="submit" variant="outline" isLoading={loading}>
          Submit Request
        </Button>
      </form>

      {order.requests.length > 0 ? (
        <ul className="space-y-1.5 border-t border-border pt-3 text-xs">
          {order.requests.map((req) => (
            <li key={req.id} className="flex items-center justify-between">
              <span>
                <strong className="uppercase">{req.requestType}</strong>: {req.reason}
              </span>
              <span className="font-semibold text-primary capitalize">{req.status}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
