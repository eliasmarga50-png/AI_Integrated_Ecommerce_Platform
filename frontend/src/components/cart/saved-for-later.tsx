"use client";

import Link from "next/link";
import type { SavedCartItem } from "@/types";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { Button } from "@/components/ui/button";

export function SavedForLaterSection({
  items,
  onMoveToCart,
  onRemove,
}: {
  items: SavedCartItem[];
  onMoveToCart: (productId: string) => void;
  onRemove: (productId: string) => void;
}) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="saved-later-heading" className="rounded-xl border border-border bg-surface p-5 space-y-3">
      <h2 id="saved-later-heading" className="text-base font-semibold">
        Saved for Later ({items.length})
      </h2>
      <div className="divide-y divide-border">
        {items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
            <div>
              <Link href={`/products/${item.productSlug}`} className="font-semibold text-primary hover:underline">
                {item.productName}
              </Link>
              <p className="text-xs text-muted-foreground">{formatMoney(item.unitPrice)}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!item.isAvailable || item.stock <= 0}
                onClick={() => onMoveToCart(item.productId)}
              >
                Move to Cart
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onRemove(item.productId)}>
                Remove
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
