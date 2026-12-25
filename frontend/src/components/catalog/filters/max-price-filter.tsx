"use client";

import { Input } from "@/components/ui/input";

export interface MaxPriceFilterProps {
  value?: string;
  onChange: (maxPrice?: string) => void;
}

export function MaxPriceFilter({ value = "", onChange }: MaxPriceFilterProps) {
  return (
    <div className="space-y-1">
      <label htmlFor="catalog-filter-max-price" className="text-xs font-medium text-muted-foreground">
        Max price (ETB)
      </label>
      <Input
        id="catalog-filter-max-price"
        type="number"
        min={0}
        placeholder="Any"
        value={value}
        onChange={(e) => onChange(e.target.value || undefined)}
      />
    </div>
  );
}
