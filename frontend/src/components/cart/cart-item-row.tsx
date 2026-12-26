"use client";

import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import type { CartItemView } from "@/types";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { Badge } from "@/components/ui/badge";
import { ProductImageFallback } from "@/components/marketplace/product-image-fallback";

export interface CartItemRowProps {
  item: CartItemView;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onSaveForLater: (productId: string) => void;
  onRemove: (productId: string) => void;
}

export function CartItemRow({
  item,
  onUpdateQuantity,
  onSaveForLater,
  onRemove,
}: CartItemRowProps) {
  return (
    <div className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center">
      <Link
        href={`/products/${item.productSlug}`}
        className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted"
      >
        <ProductImageFallback src={item.imageUrl ?? undefined} alt={item.productName} />
      </Link>

      <div className="min-w-0 flex-1 space-y-1">
        <Link
          href={`/products/${item.productSlug}`}
          className="text-sm font-semibold text-foreground hover:text-primary"
        >
          {item.productName}
        </Link>
        {item.variantSku ? (
          <p className="text-xs text-muted-foreground">SKU: {item.variantSku}</p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-foreground">{formatMoney(item.unitPrice)}</span>
          {item.priceChanged && item.previousPrice ? (
            <Badge variant="accent">Was {formatMoney(item.previousPrice)}</Badge>
          ) : null}
          {!item.isAvailable || item.stock <= 0 ? (
            <Badge variant="danger">Out of stock</Badge>
          ) : item.quantity > item.stock ? (
            <Badge variant="danger">Only {item.stock} available</Badge>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-md border border-border bg-surface">
          <button
            type="button"
            aria-label={`Decrease quantity of ${item.productName}`}
            disabled={item.quantity <= 1}
            onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
            className="px-2.5 py-1 text-sm font-semibold disabled:opacity-40"
          >
            -
          </button>
          <span className="min-w-[2rem] text-center text-xs font-semibold">{item.quantity}</span>
          <button
            type="button"
            aria-label={`Increase quantity of ${item.productName}`}
            disabled={item.quantity >= item.stock}
            onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
            className="px-2.5 py-1 text-sm font-semibold disabled:opacity-40"
          >
            +
          </button>
        </div>

        <span className="min-w-[90px] text-right text-sm font-bold text-foreground">
          {formatMoney(item.subtotal)}
        </span>

        <button
          type="button"
          aria-label={`Save ${item.productName} for later`}
          onClick={() => onSaveForLater(item.productId)}
          className="rounded p-1.5 text-muted-foreground hover:bg-surface-muted hover:text-primary"
        >
          <Bookmark className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-label={`Remove ${item.productName} from cart`}
          onClick={() => onRemove(item.productId)}
          className="rounded p-1.5 text-muted-foreground hover:bg-surface-muted hover:text-danger"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
