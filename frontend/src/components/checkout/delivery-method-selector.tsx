"use client";

import { Truck } from "lucide-react";
import { cn } from "@/lib/utils";

export type DeliveryMethod = "standard" | "express" | "pickup";

const DELIVERY_OPTIONS: Array<{
  id: DeliveryMethod;
  title: string;
  subtitle: string;
  feeLabel: string;
}> = [
  {
    id: "standard",
    title: "Standard Delivery",
    subtitle: "1–3 business days per seller shipment",
    feeLabel: "ETB 50.00 / seller",
  },
  {
    id: "express",
    title: "Express Priority Delivery",
    subtitle: "Same-day or next-day regional dispatch",
    feeLabel: "ETB 120.00 / seller",
  },
  {
    id: "pickup",
    title: "Storefront Pickup",
    subtitle: "Collect directly from the seller's shop",
    feeLabel: "Free",
  },
];

export function DeliveryMethodSelector({
  value,
  onChange,
}: {
  value: DeliveryMethod;
  onChange: (method: DeliveryMethod) => void;
}) {
  return (
    <section aria-labelledby="chk-delivery-heading" className="rounded-xl border border-border bg-surface p-5 space-y-3">
      <h2 id="chk-delivery-heading" className="flex items-center gap-2 text-base font-semibold">
        <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
        <span>2. Delivery Method</span>
      </h2>

      <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Delivery method">
        {DELIVERY_OPTIONS.map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.id)}
              className={cn(
                "rounded-xl border p-3.5 text-left transition-colors",
                selected
                  ? "border-primary bg-teal-50/60"
                  : "border-border bg-surface hover:bg-surface-muted"
              )}
            >
              <p className="text-sm font-semibold text-foreground">{opt.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{opt.subtitle}</p>
              <p className="mt-2 text-xs font-bold text-primary">{opt.feeLabel}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
