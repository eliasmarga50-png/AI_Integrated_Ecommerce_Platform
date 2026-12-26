"use client";

import { useState, type FormEvent } from "react";
import { Truck } from "lucide-react";
import { assignSellerDeliveryApi } from "@/lib/api/payments";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export function SellerDeliveryManager({
  orderNumbers,
  onAssigned,
}: {
  orderNumbers: string[];
  onAssigned?: () => void;
}) {
  const [orderNumber, setOrderNumber] = useState(orderNumbers[0] ?? "");
  const [courierName, setCourierName] = useState("");
  const [courierPhone, setCourierPhone] = useState("");
  const [status, setStatus] = useState<"assigned" | "in_transit" | "delivered">("assigned");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (orderNumbers.length === 0) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const targetOrder = orderNumber || orderNumbers[0] || "";
      const res = await assignSellerDeliveryApi(targetOrder, {
        courierName,
        courierPhone,
        status,
      });
      setMessage(`Courier assigned (${res.trackingCode}) — Status: ${res.status}`);
      onAssigned?.();
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="seller-delivery-heading"
      className="rounded-xl border border-border bg-surface p-5 space-y-4"
    >
      <h2 id="seller-delivery-heading" className="flex items-center gap-2 text-base font-semibold">
        <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
        <span>Manual Delivery &amp; Courier Assignment</span>
      </h2>

      {error ? <NotificationBanner variant="error" title="Delivery error" message={error} /> : null}
      {message ? <NotificationBanner variant="success" title="Delivery updated" message={message} /> : null}

      <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1.5">
          <label htmlFor="dlv-order" className="block text-sm font-medium">
            Order #
          </label>
          <select
            id="dlv-order"
            value={orderNumber || orderNumbers[0]}
            onChange={(e) => setOrderNumber(e.target.value)}
            className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
          >
            {orderNumbers.map((num) => (
              <option key={num} value={num}>
                {num}
              </option>
            ))}
          </select>
        </div>

        <FormField id="dlv-courier" label="Courier Name" required>
          <Input
            id="dlv-courier"
            required
            placeholder="Courier / Driver"
            value={courierName}
            onChange={(e) => setCourierName(e.target.value)}
          />
        </FormField>

        <FormField id="dlv-phone" label="Courier Phone">
          <Input
            id="dlv-phone"
            placeholder="+251..."
            value={courierPhone}
            onChange={(e) => setCourierPhone(e.target.value)}
          />
        </FormField>

        <div className="space-y-1.5">
          <label htmlFor="dlv-status" className="block text-sm font-medium">
            Status
          </label>
          <select
            id="dlv-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as "assigned" | "in_transit" | "delivered")}
            className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
          >
            <option value="assigned">Assigned</option>
            <option value="in_transit">In Transit</option>
            <option value="delivered">Delivered</option>
          </select>
        </div>

        <div className="flex items-end">
          <Button type="submit" isLoading={loading} className="w-full">
            Update Delivery
          </Button>
        </div>
      </form>
    </section>
  );
}
