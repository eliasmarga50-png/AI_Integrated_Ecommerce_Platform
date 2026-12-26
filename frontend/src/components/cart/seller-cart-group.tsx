"use client";

import Link from "next/link";
import { Store } from "lucide-react";
import type { SellerCartGroup } from "@/types";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { CartItemRow } from "@/components/cart/cart-item-row";

export interface SellerCartGroupCardProps {
  group: SellerCartGroup;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onSaveForLater: (productId: string) => void;
  onRemove: (productId: string) => void;
}

export function SellerCartGroupCard({
  group,
  onUpdateQuantity,
  onSaveForLater,
  onRemove,
}: SellerCartGroupCardProps) {
  return (
    <section className="rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Store className="h-4 w-4 text-primary" aria-hidden="true" />
          {group.shopSlug ? (
            <Link
              href={`/shops/${group.shopSlug}`}
              className="text-sm font-semibold text-foreground hover:text-primary"
            >
              {group.shopName}
            </Link>
          ) : (
            <span className="text-sm font-semibold text-foreground">{group.shopName}</span>
          )}
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          Seller subtotal: <strong className="text-foreground">{formatMoney(group.subtotal)}</strong>
        </span>
      </div>

      <div className="divide-y divide-border">
        {group.items.map((item) => (
          <CartItemRow
            key={item.id}
            item={item}
            onUpdateQuantity={onUpdateQuantity}
            onSaveForLater={onSaveForLater}
            onRemove={onRemove}
          />
        ))}
      </div>
    </section>
  );
}
