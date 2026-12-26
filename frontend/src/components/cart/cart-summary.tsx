import Link from "next/link";
import type { CartPayload } from "@/types";
import { formatMoney } from "@/components/marketplace/product-pricing";

export function CartSummaryCard({
  cart,
  ctaHref = "/checkout",
  ctaLabel = "Proceed to Checkout",
}: {
  cart: CartPayload;
  ctaHref?: string;
  ctaLabel?: string;
}) {
  return (
    <aside
      aria-label="Order summary"
      className="rounded-xl border border-border bg-surface p-5 space-y-4"
    >
      <h2 className="text-base font-semibold">Order Summary</h2>

      <dl className="space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal ({cart.totalItems} items)</dt>
          <dd className="font-medium">{formatMoney(cart.subtotal, cart.currency)}</dd>
        </div>
        {cart.discountAmount > 0 ? (
          <div className="flex justify-between text-success">
            <dt>Discount ({cart.appliedCoupon})</dt>
            <dd>-{formatMoney(cart.discountAmount, cart.currency)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt className="text-muted-foreground">
            Delivery ({cart.sellerGroups.length} seller{cart.sellerGroups.length === 1 ? "" : "s"})
          </dt>
          <dd className="font-medium">{formatMoney(cart.deliveryFee, cart.currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Estimated VAT (15%)</dt>
          <dd className="font-medium">{formatMoney(cart.taxAmount, cart.currency)}</dd>
        </div>
        <div className="flex justify-between border-t border-border pt-3 text-base font-bold">
          <dt>Total</dt>
          <dd>{formatMoney(cart.totalAmount, cart.currency)}</dd>
        </div>
      </dl>

      <Link
        href={ctaHref}
        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-[var(--primary-hover)]"
      >
        {ctaLabel}
      </Link>
    </aside>
  );
}
