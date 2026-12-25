"use client";

import { Input } from "@/components/ui/input";

export interface MinPriceFilterProps {
  value?: string;
  onChange: (minPrice?: string) => void;
}

export function MinPriceFilter({ value = "", onChange }: MinPriceFilterProps) {
  return (
    <div className="space-y-1">
      <label htmlFor="catalog-filter-min-price" className="text-xs font-medium text-muted-foreground">
        Min price (ETB)
      </label>
      <Input
        id="catalog-filter-min-price"
        type="number"
        min={0}
        placeholder="0"
        value={value}
        onChange={(e) => onChange(e.target.value || undefined)}
      />
    </div>
  );
}
