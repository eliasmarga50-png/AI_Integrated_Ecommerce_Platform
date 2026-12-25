"use client";

import { Input } from "@/components/ui/input";

export interface BrandFilterProps {
  value?: string;
  onChange: (brand?: string) => void;
}

export function BrandFilter({ value = "", onChange }: BrandFilterProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="catalog-filter-brand" className="text-xs font-medium text-muted-foreground">
        Brand
      </label>
      <Input
        id="catalog-filter-brand"
        placeholder="e.g. Jimma Roasters"
        value={value}
        onChange={(e) => onChange(e.target.value || undefined)}
      />
    </div>
  );
}
