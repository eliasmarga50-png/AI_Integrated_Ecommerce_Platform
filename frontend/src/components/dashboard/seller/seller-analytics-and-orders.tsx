"use client";

import Link from "next/link";
import { Bell, Sparkles } from "lucide-react";
import type { SellerDashboardPayload } from "@/lib/api/dashboards";
import { updateSellerFulfillmentApi } from "@/lib/api/cart";
import { DashboardTable } from "@/components/dashboard/dashboard-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/components/marketplace/product-pricing";

export function SellerAnalyticsAndOrders({ data }: { data: SellerDashboardPayload }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Active Products</p>
          <p className="mt-1 text-2xl font-bold">{data.stats.totalProducts}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Low Stock Alerts</p>
          <p className="mt-1 text-2xl font-bold text-warning">{data.stats.lowStockCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Storefront Orders</p>
          <p className="mt-1 text-2xl font-bold">{data.stats.totalOrders}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Estimated Revenue</p>
          <p className="mt-1 text-2xl font-bold text-primary">
            {formatMoney(data.stats.totalRevenue, "ETB")}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-5 w-5 text-accent shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">AI Seller Copilot</p>
              <p className="text-xs text-muted-foreground">
                Generate product descriptions and analyze storefront demand.
              </p>
            </div>
          </div>
          <Link
            href="/ai/assistant"
            className="shrink-0 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            Open Copilot
          </Link>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 flex items-start gap-2.5">
          <Bell className="mt-0.5 h-5 w-5 text-primary shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">Seller Notifications</p>
            <p className="text-xs text-muted-foreground">
              {data.stats.lowStockCount > 0
                ? `${data.stats.lowStockCount} product(s) are running low on stock.`
                : "All storefront inventory levels are healthy."}
            </p>
          </div>
        </div>
      </div>

      <section aria-labelledby="seller-orders-heading" className="space-y-3">
        <h2 id="seller-orders-heading" className="text-base font-semibold">
          Storefront Orders
        </h2>
        <DashboardTable
          caption="Seller storefront orders"
          rows={data.orders}
          rowKey={(o) => o.id}
          emptyMessage="No orders received for your storefront yet."
          columns={[
            { key: "orderNumber", header: "Order #", render: (o) => o.orderNumber },
            {
              key: "status",
              header: "Status",
              render: (o) => <Badge variant="primary">{o.status}</Badge>,
            },
            {
              key: "totalAmount",
              header: "Total",
              align: "right",
              render: (o) => formatMoney(o.totalAmount, o.currency),
            },
            {
              key: "fulfill",
              header: "Fulfillment",
              align: "right",
              render: (o) => (
                <div className="flex justify-end gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void updateSellerFulfillmentApi(o.orderNumber, "accepted")}
                  >
                    Accept
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void updateSellerFulfillmentApi(o.orderNumber, "dispatched")}
                  >
                    Dispatch
                  </Button>
                </div>
              ),
            },
            { key: "createdAt", header: "Date", render: (o) => o.createdAt.slice(0, 10) },
          ]}
        />
      </section>

      <section aria-labelledby="seller-reviews-heading" className="rounded-xl border border-border bg-surface p-5 space-y-3">
        <h2 id="seller-reviews-heading" className="text-base font-semibold">
          Customer Reviews ({data.reviews.length})
        </h2>
        {data.reviews.length === 0 ? (
          <p className="text-xs text-muted-foreground">No customer reviews for your products yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {data.reviews.map((rev) => (
              <div key={rev.id} className="py-2.5 text-xs space-y-0.5">
                <div className="flex items-center justify-between font-semibold">
                  <span>{rev.productName}</span>
                  <span className="text-accent">★ {rev.rating}/5</span>
                </div>
                <p className="text-foreground">{rev.title}</p>
                <p className="text-muted-foreground">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
