import { RotateCcw, ShieldCheck, Truck } from "lucide-react";

export function DeliveryInformation({ locationCity = "Jimma" }: { locationCity?: string }) {
  return (
    <section
      aria-label="Delivery and return information"
      className="rounded-xl border border-border bg-surface-muted/60 p-4 space-y-2.5 text-xs"
    >
      <div className="flex items-start gap-2.5">
        <Truck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <p className="font-semibold text-foreground">Standard Regional Delivery</p>
          <p className="text-muted-foreground">
            Dispatched from {locationCity}. Estimated arrival in 1–3 business days.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-2.5">
        <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <p className="font-semibold text-foreground">7-Day Return Eligibility</p>
          <p className="text-muted-foreground">
            Request returns directly from your order detail page if an item arrives damaged.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-muted-foreground">
          Protected checkout via Chapa &amp; Telebirr with server-verified totals.
        </p>
      </div>
    </section>
  );
}
