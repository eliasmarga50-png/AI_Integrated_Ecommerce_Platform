"use client";

import { Printer } from "lucide-react";
import type { FullOrderPayload } from "@/types";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { Button } from "@/components/ui/button";

export function OrderReceiptCard({ order }: { order: FullOrderPayload }) {
  return (
    <section aria-labelledby="receipt-heading" className="rounded-xl border border-border bg-surface p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div>
          <h2 id="receipt-heading" className="text-base font-semibold">
            Order Receipt
          </h2>
          <p className="text-xs text-muted-foreground">
            {order.orderNumber} &bull; Issued {order.createdAt.slice(0, 10)}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Print Receipt</span>
        </Button>
      </div>

      <dl className="space-y-1.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{formatMoney(order.subtotalAmount, order.currency)}</dd>
        </div>
        {order.discountAmount > 0 ? (
          <div className="flex justify-between text-success">
            <dt>Discount ({order.couponCode})</dt>
            <dd>-{formatMoney(order.discountAmount, order.currency)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Delivery ({order.deliveryMethod})</dt>
          <dd>{formatMoney(order.deliveryFee, order.currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">VAT (15%)</dt>
          <dd>{formatMoney(order.taxAmount, order.currency)}</dd>
        </div>
        <div className="flex justify-between border-t border-border pt-2 font-bold">
          <dt>Total Paid / Due</dt>
          <dd>{formatMoney(order.totalAmount, order.currency)}</dd>
        </div>
      </dl>
    </section>
  );
}
