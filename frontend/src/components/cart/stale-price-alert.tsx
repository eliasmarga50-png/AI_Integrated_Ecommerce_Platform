import { AlertTriangle } from "lucide-react";
import type { StalePriceAlert } from "@/types";
import { formatMoney } from "@/components/marketplace/product-pricing";

export function StalePriceAlertBanner({ alerts }: { alerts: StalePriceAlert[] }) {
  if (alerts.length === 0) return null;

  return (
    <div
      role="status"
      className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-1.5"
    >
      <div className="flex items-center gap-2 font-semibold">
        <AlertTriangle className="h-4 w-4 text-warning shrink-0" aria-hidden="true" />
        <span>Price updates detected since you added items</span>
      </div>
      <ul className="list-disc pl-6 space-y-0.5">
        {alerts.map((alert) => (
          <li key={alert.productId}>
            <strong>{alert.productName}</strong>: updated from{" "}
            <span className="line-through">{formatMoney(alert.previousPrice)}</span> to{" "}
            <strong>{formatMoney(alert.currentPrice)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
