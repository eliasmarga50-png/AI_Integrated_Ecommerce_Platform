"use client";

import type { Product } from "@/types";
import { cn } from "@/lib/utils";

export interface VariationSelectorProps {
  variations?: Product["variations"];
  selectedSku?: string;
  onSelect: (sku: string) => void;
}

export function VariationSelector({
  variations,
  selectedSku,
  onSelect,
}: VariationSelectorProps) {
  if (!variations || variations.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Select Option
      </p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Product variations">
        {variations.map((variant) => {
          const isSelected = variant.sku === selectedSku;
          const outOfStock = variant.stock <= 0;
          return (
            <button
              key={variant.sku}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={outOfStock}
              onClick={() => onSelect(variant.sku)}
              className={cn(
                "rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                isSelected
                  ? "border-primary bg-teal-50 text-primary"
                  : "border-border bg-surface text-foreground hover:bg-surface-muted",
                outOfStock && "opacity-50 line-through cursor-not-allowed"
              )}
            >
              {variant.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
