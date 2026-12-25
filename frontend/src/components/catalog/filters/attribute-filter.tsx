"use client";

import { Input } from "@/components/ui/input";

export interface AttributeFilterProps {
  value?: string;
  onChange: (attribute?: string) => void;
}

export function AttributeFilter({ value = "", onChange }: AttributeFilterProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="catalog-filter-attribute" className="text-xs font-medium text-muted-foreground">
        Attribute / Spec
      </label>
      <Input
        id="catalog-filter-attribute"
        placeholder="e.g. Organic, 500g, Black"
        value={value}
        onChange={(e) => onChange(e.target.value || undefined)}
      />
    </div>
  );
}
