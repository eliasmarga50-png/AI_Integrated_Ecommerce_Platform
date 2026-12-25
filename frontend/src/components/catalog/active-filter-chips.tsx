"use client";

import { X } from "lucide-react";
import type { CatalogQueryParams } from "@/lib/api/catalog";
import { Button } from "@/components/ui/button";

export interface ActiveFilterChipsProps {
  filters: CatalogQueryParams;
  lockedCategorySlug?: string;
  onRemove: (key: keyof CatalogQueryParams) => void;
  onClearAll: () => void;
}

export function ActiveFilterChips({
  filters,
  lockedCategorySlug,
  onRemove,
  onClearAll,
}: ActiveFilterChipsProps) {
  const chips: Array<{ key: keyof CatalogQueryParams; label: string }> = [];

  if (filters.q) chips.push({ key: "q", label: `Search: ${filters.q}` });
  if (filters.category && !lockedCategorySlug)
    chips.push({ key: "category", label: `Category: ${filters.category}` });
  if (filters.brand) chips.push({ key: "brand", label: `Brand: ${filters.brand}` });
  if (filters.attribute) chips.push({ key: "attribute", label: `Spec: ${filters.attribute}` });
  if (filters.min_price) chips.push({ key: "min_price", label: `Min: ${filters.min_price} ETB` });
  if (filters.max_price) chips.push({ key: "max_price", label: `Max: ${filters.max_price} ETB` });
  if (filters.seller) chips.push({ key: "seller", label: `Seller: ${filters.seller}` });
  if (filters.location) chips.push({ key: "location", label: `Location: ${filters.location}` });
  if (filters.in_stock) chips.push({ key: "in_stock", label: "In stock only" });

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => onRemove(chip.key)}
          className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-primary hover:bg-teal-100"
        >
          <span>{chip.label}</span>
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      ))}
      <Button variant="ghost" size="sm" onClick={onClearAll}>
        Clear all filters
      </Button>
    </div>
  );
}
