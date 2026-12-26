import { CheckCircle2, Circle, Package, Truck } from "lucide-react";
import type { SellerFulfillmentGroup } from "@/types";
import { Badge } from "@/components/ui/badge";

const STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"] as const;

export function OrderTrackingTimeline({
  status,
  fulfillmentGroups,
}: {
  status: string;
  fulfillmentGroups: SellerFulfillmentGroup[];
}) {
  const activeIdx = STEPS.indexOf(status as (typeof STEPS)[number]);

  return (
    <section aria-labelledby="tracking-heading" className="rounded-xl border border-border bg-surface p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h2 id="tracking-heading" className="flex items-center gap-2 text-base font-semibold">
          <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Order Tracking</span>
        </h2>
        <Badge variant={status === "cancelled" ? "danger" : "primary"}>{status}</Badge>
      </div>

      {status === "cancelled" ? (
        <p className="text-sm text-danger font-medium">
          This order has been cancelled and inventory was released.
        </p>
      ) : (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {STEPS.map((step, idx) => {
            const done = activeIdx >= idx;
            return (
              <li
                key={step}
                className={`flex items-center gap-2 rounded-lg border p-2.5 text-xs ${
                  done ? "border-primary bg-teal-50/60 font-semibold text-primary" : "border-border text-muted-foreground"
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
                )}
                <span className="capitalize">{step}</span>
              </li>
            );
          })}
        </ol>
      )}

      {fulfillmentGroups.length > 0 ? (
        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Seller Fulfillment Groups
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {fulfillmentGroups.map((fg) => (
              <div key={fg.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-foreground">{fg.shopName}</p>
                    {fg.trackingCode ? (
                      <p className="text-muted-foreground">Tracking: {fg.trackingCode}</p>
                    ) : null}
                  </div>
                </div>
                <Badge variant="default">{fg.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
