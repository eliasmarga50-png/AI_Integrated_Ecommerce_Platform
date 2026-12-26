"use client";

import { useEffect, useState } from "react";
import type { SellerPayoutEntry } from "@/types";
import { fetchSellerPayoutsApi } from "@/lib/api/payments";
import { DashboardTable } from "@/components/dashboard/dashboard-table";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/components/marketplace/product-pricing";

export function SellerPayoutLedgerView() {
  const [entries, setEntries] = useState<SellerPayoutEntry[]>([]);

  useEffect(() => {
    void fetchSellerPayoutsApi().then(setEntries).catch(() => setEntries([]));
  }, []);

  return (
    <section aria-labelledby="seller-payouts-heading" className="space-y-3">
      <h2 id="seller-payouts-heading" className="text-base font-semibold">
        Seller Payout Ledger (5% Platform Commission)
      </h2>
      <DashboardTable
        caption="Seller payout ledger"
        rows={entries}
        rowKey={(e) => e.id}
        emptyMessage="Completed order payouts will appear here."
        columns={[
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
  );
}
