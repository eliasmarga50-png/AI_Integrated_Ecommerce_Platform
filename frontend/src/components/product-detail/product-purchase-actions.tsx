"use client";

import { useState } from "react";
import { Heart, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ProductPurchaseActionsProps {
  productName: string;
  stock: number;
  isAvailable: boolean;
  onAddToCart?: (quantity: number) => void;
  onToggleWishlist?: (saved: boolean) => void;
}

export function ProductPurchaseActions({
  productName,
  stock,
  isAvailable,
  onAddToCart,
  onToggleWishlist,
}: ProductPurchaseActionsProps) {
  const [quantity, setQuantity] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canBuy = isAvailable && stock > 0;

  const handleAdd = () => {
    if (!canBuy) return;
    const safeQty = Math.max(1, Math.min(stock, quantity));
    onAddToCart?.(safeQty);
    setFeedback(`Added ${safeQty} × ${productName} to cart.`);
  };

  const handleWishlist = () => {
    const next = !wishlisted;
    setWishlisted(next);
    onToggleWishlist?.(next);
    setFeedback(next ? "Saved to wishlist." : "Removed from wishlist.");
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-lg border border-border bg-surface">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={!canBuy || quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-3 py-2 text-sm font-semibold disabled:opacity-40"
          >
            -
          </button>
          <span className="min-w-[2.5rem] text-center text-sm font-semibold" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={!canBuy || quantity >= stock}
            onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
            className="px-3 py-2 text-sm font-semibold disabled:opacity-40"
          >
            +
          </button>
        </div>

        <Button
          size="lg"
          disabled={!canBuy}
          onClick={handleAdd}
          className="flex-1 min-w-[160px]"
        >
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          <span>{canBuy ? "Add to Cart" : "Out of Stock"}</span>
        </Button>

        <Button
          variant="outline"
          size="lg"
          aria-pressed={wishlisted}
          aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
          onClick={handleWishlist}
        >
          <Heart
            className={`h-4 w-4 ${wishlisted ? "fill-danger text-danger" : ""}`}
            aria-hidden="true"
          />
        </Button>
      </div>

      {feedback ? (
        <p role="status" className="text-xs font-medium text-primary">
          {feedback}
        </p>
      ) : null}
    </div>
  );
}
