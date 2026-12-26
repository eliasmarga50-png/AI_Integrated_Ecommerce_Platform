import type { CartPayload } from "@/types";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { Button } from "@/components/ui/button";

export function CheckoutOrderSummary({
  cart,
  submitting,
}: {
  cart: CartPayload;
  submitting: boolean;
}) {
  return (
    <aside
      aria-label="Checkout summary"
      className="rounded-xl border border-border bg-surface p-5 space-y-4"
    >
      <h2 className="text-base font-semibold">3. Multi-Vendor Order Summary</h2>

      <div className="space-y-2 border-b border-border pb-3">
        {cart.sellerGroups.map((group) => (
          <div key={group.shopId ?? "direct"} className="flex justify-between text-xs">
            <span className="text-muted-foreground">
              {group.shopName} ({group.items.length} item{group.items.length === 1 ? "" : "s"})
            </span>
            <span className="font-semibold text-foreground">
              {formatMoney(group.subtotal, cart.currency)}
            </span>
          </div>
        ))}
      </div>

      <dl className="space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{formatMoney(cart.subtotal, cart.currency)}</dd>
        </div>
        {cart.discountAmount > 0 ? (
          <div className="flex justify-between text-success">
            <dt>Discount ({cart.appliedCoupon})</dt>
            <dd>-{formatMoney(cart.discountAmount, cart.currency)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Delivery Fee</dt>
          <dd>{formatMoney(cart.deliveryFee, cart.currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">VAT (15%)</dt>
          <dd>{formatMoney(cart.taxAmount, cart.currency)}</dd>
        </div>
        <div className="flex justify-between border-t border-border pt-3 text-base font-bold">
          <dt>Server-Verified Total</dt>
          <dd>{formatMoney(cart.totalAmount, cart.currency)}</dd>
        </div>
      </dl>

      <Button type="submit" isLoading={submitting} className="w-full" size="lg">
        Place Multi-Vendor Order
      </Button>
    </aside>
  );
}
