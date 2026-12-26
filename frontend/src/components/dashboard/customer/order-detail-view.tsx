"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchCustomerOrderDetail, type CustomerOrder } from "@/lib/api/dashboards";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";

export function CustomerOrderDetailView({ orderNumber }: { orderNumber: string }) {
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCustomerOrderDetail(orderNumber)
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
      <main className="marketplace-container max-w-3xl py-8 space-y-6">
        <Link href="/orders" className="text-xs font-semibold text-primary hover:underline">
          ← Back to Orders
        </Link>

        {loading ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : error || !order ? (
          <ErrorState title="Order not found" message={error ?? "Unable to load order."} />
        ) : (
          <div className="rounded-xl border border-border bg-surface p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <div>
                <h1 className="text-xl font-bold">Order {order.orderNumber}</h1>
                <p className="text-xs text-muted-foreground">Placed on {order.createdAt.slice(0, 10)}</p>
              </div>
              <Badge variant="primary">{order.status}</Badge>
            </div>

            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Shipping Address</p>
                <p>{order.shippingAddress}</p>
                <p className="text-muted-foreground">{order.shippingCity} &bull; {order.shippingPhone}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Order Total</p>
                <p className="text-lg font-bold">{formatMoney(order.totalAmount, order.currency)}</p>
              </div>
            </div>

            <div className="divide-y divide-border border-t border-border pt-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.quantity} × {formatMoney(item.unitPrice, order.currency)}
                    </p>
                  </div>
                  <span className="font-semibold">{formatMoney(item.subtotal, order.currency)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </ProtectedRoute>
  );
}
