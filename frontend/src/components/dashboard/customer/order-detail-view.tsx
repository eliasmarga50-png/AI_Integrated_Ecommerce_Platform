"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchOrderTrackingApi } from "@/lib/api/cart";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import type { FullOrderPayload } from "@/types";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { OrderTrackingTimeline } from "@/components/orders/order-tracking-timeline";
import { OrderActionsPanel } from "@/components/orders/order-actions-panel";
import { OrderReceiptCard } from "@/components/orders/order-receipt";
import { PaymentInitiator } from "@/components/payments/payment-initiator";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";

export function CustomerOrderDetailView({ orderNumber }: { orderNumber: string }) {
  const [order, setOrder] = useState<FullOrderPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchOrderTrackingApi(orderNumber)
      .then((res) => {
        if (active) setOrder(res);
      })
      .catch((err) => {
        if (active) setError(getUserFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderNumber]);

  return (
    <ProtectedRoute>
      <main className="marketplace-container max-w-4xl py-8 space-y-6">
        <Link href="/orders" className="text-xs font-semibold text-primary hover:underline">
          ← Back to Orders
        </Link>

        {loading ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : error || !order ? (
          <ErrorState title="Order not found" message={error ?? "Unable to load order."} />
        ) : (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-surface p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                <div>
                  <h1 className="text-xl font-bold">Order {order.orderNumber}</h1>
                  <p className="text-xs text-muted-foreground">
                    Placed on {order.createdAt.slice(0, 10)} &bull; {order.shippingCity}
                  </p>
                </div>
                <Badge variant="primary">{order.status}</Badge>
              </div>

              <div className="divide-y divide-border">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.shopName} &bull; {item.quantity} ×{" "}
                        {formatMoney(item.unitPrice, order.currency)}
                      </p>
                    </div>
                    <span className="font-semibold">
                      {formatMoney(item.subtotal, order.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <PaymentInitiator
              orderNumber={order.orderNumber}
              orderStatus={order.status}
              onVerified={() => {
                void fetchOrderTrackingApi(order.orderNumber).then(setOrder);
              }}
            />
            <OrderTrackingTimeline
              status={order.status}
              fulfillmentGroups={order.fulfillmentGroups}
            />
            <OrderActionsPanel order={order} onUpdated={setOrder} />
            <OrderReceiptCard order={order} />
          </div>
        )}
      </main>
    </ProtectedRoute>
  );
}
