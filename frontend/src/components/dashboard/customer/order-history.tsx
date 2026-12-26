"use client";

import Link from "next/link";
import type { CustomerOrder } from "@/lib/api/dashboards";
import { DashboardTable } from "@/components/dashboard/dashboard-table";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/components/marketplace/product-pricing";

export function CustomerOrderHistory({ orders }: { orders: CustomerOrder[] }) {
  return (
    <section aria-labelledby="order-history-heading" className="space-y-3">
      <h2 id="order-history-heading" className="text-base font-semibold">
        Order History
      </h2>
      <DashboardTable
        caption="Customer order history"
        rows={orders}
        rowKey={(o) => o.id}
        emptyMessage="You have not placed any orders yet."
        columns={[
          {
            key: "orderNumber",
            header: "Order #",
            render: (o) => (
              <Link
                href={`/orders/${encodeURIComponent(o.orderNumber)}`}
                className="font-semibold text-primary hover:underline"
              >
                {o.orderNumber}
              </Link>
            ),
          },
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
            key: "createdAt",
            header: "Date",
            render: (o) => o.createdAt.slice(0, 10),
          },
        ]}
      />
    </section>
  );
}
