"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchPaymentHistoryApi } from "@/lib/api/payments";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import type { PaymentView } from "@/types";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { DashboardTable } from "@/components/dashboard/dashboard-table";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";

export default function PaymentsHistoryPage() {
  const [payments, setPayments] = useState<PaymentView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchPaymentHistoryApi()
      .then((res) => {
        if (active) setPayments(res);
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
  }, []);

  return (
    <ProtectedRoute>
      <main className="marketplace-container py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Payment History</h1>
            <p className="text-sm text-muted-foreground">
              Review all transaction references, gateways, and verification statuses.
            </p>
          </div>
          <Link href="/payments/verify" className="text-xs font-semibold text-primary hover:underline">
            Verify a Pending Payment →
          </Link>
        </div>

        {loading ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : error ? (
          <ErrorState message={error} />
        ) : (
          <DashboardTable
            caption="Customer payment history"
            rows={payments}
            rowKey={(p) => p.id}
            emptyMessage="No payment records yet."
            columns={[
              { key: "txRef", header: "Reference", render: (p) => p.transactionReference },
              {
                key: "order",
                header: "Order",
                render: (p) => (
                  <Link
                    href={`/orders/${encodeURIComponent(p.orderNumber)}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {p.orderNumber}
                  </Link>
                ),
              },
              { key: "gateway", header: "Gateway", render: (p) => p.gateway.toUpperCase() },
              {
                key: "amount",
                header: "Amount",
                align: "right",
                render: (p) => formatMoney(p.amount, p.currency),
              },
              { key: "status", header: "Status", render: (p) => <Badge>{p.status}</Badge> },
              { key: "date", header: "Date", render: (p) => p.createdAt.slice(0, 10) },
            ]}
          />
        )}
      </main>
    </ProtectedRoute>
  );
}
