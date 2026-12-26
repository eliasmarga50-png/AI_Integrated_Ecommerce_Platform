"use client";

import { useCallback, useEffect, useState } from "react";
import type { PaymentView, SellerPayoutEntry } from "@/types";
import {
  adminRefundPaymentApi,
  fetchAdminPaymentOversightApi,
} from "@/lib/api/payments";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { DashboardTable } from "@/components/dashboard/dashboard-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export function AdminPaymentOversight() {
  const [payments, setPayments] = useState<PaymentView[]>([]);
  const [payouts, setPayouts] = useState<SellerPayoutEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchAdminPaymentOversightApi()
      .then((res) => {
        setPayments(res.payments);
        setPayouts(res.payouts);
      })
      .catch((err) => setError(getUserFriendlyErrorMessage(err)));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRefund = async (txRef: string) => {
    setError(null);
    setStatusMsg(null);
    try {
      await adminRefundPaymentApi(txRef, "Admin authorized refund");
      setStatusMsg(`Refund completed for ${txRef}.`);
      load();
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {error ? <NotificationBanner variant="error" title="Oversight error" message={error} /> : null}
      {statusMsg ? <NotificationBanner variant="success" title="Refund processed" message={statusMsg} /> : null}

      <section aria-labelledby="admin-payments-heading" className="space-y-3">
        <h2 id="admin-payments-heading" className="text-lg font-semibold">
          Payment Oversight &amp; Refunds
        </h2>
        <DashboardTable
          caption="Platform payment oversight"
          rows={payments}
          rowKey={(p) => p.id}
          emptyMessage="No payments recorded yet."
          columns={[
            { key: "txRef", header: "Reference", render: (p) => p.transactionReference },
            { key: "order", header: "Order #", render: (p) => p.orderNumber },
            { key: "gateway", header: "Gateway", render: (p) => p.gateway.toUpperCase() },
            {
              key: "amount",
              header: "Amount",
              align: "right",
              render: (p) => formatMoney(p.amount, p.currency),
            },
            { key: "status", header: "Status", render: (p) => <Badge>{p.status}</Badge> },
            {
              key: "refund",
              header: "Action",
              align: "right",
              render: (p) =>
                p.status === "completed" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleRefund(p.transactionReference)}
                  >
                    Refund
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                ),
            },
          ]}
        />
      </section>

      <section aria-labelledby="admin-payouts-heading" className="space-y-3">
        <h2 id="admin-payouts-heading" className="text-lg font-semibold">
          Seller Commission &amp; Payout Ledger
        </h2>
        <DashboardTable
          caption="Platform seller payout ledger"
          rows={payouts}
          rowKey={(e) => e.id}
          emptyMessage="No payout ledger entries yet."
          columns={[
            { key: "shop", header: "Shop", render: (e) => e.shopName },
            { key: "order", header: "Order #", render: (e) => e.orderNumber },
            { key: "gross", header: "Gross", align: "right", render: (e) => formatMoney(e.grossAmount) },
            {
              key: "commission",
              header: "Commission",
              align: "right",
              render: (e) => formatMoney(e.commissionAmount),
            },
            {
              key: "net",
              header: "Net Payout",
              align: "right",
              render: (e) => formatMoney(e.netPayoutAmount),
            },
            { key: "status", header: "Status", render: (e) => <Badge>{e.status}</Badge> },
          ]}
        />
      </section>
    </div>
  );
}
