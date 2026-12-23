"use client";

import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface CatalogFilterValues {
  categorySlug?: string;
  minPrice?: string;
  maxPrice?: string;
  inStockOnly?: boolean;
  sortBy?: "newest" | "price_asc" | "price_desc" | "popular";
}

export interface FilterPanelProps {
  values: CatalogFilterValues;
  categories: Array<{ slug: string; name: string }>;
  onChange: (next: CatalogFilterValues) => void;
  onReset: () => void;
  className?: string;
}

export function FilterPanel({
  values,
  categories,
  onChange,
  onReset,
  className,
}: FilterPanelProps) {
  return (
    <aside
      aria-label="Product filters"
      className={cn("rounded-xl border border-border bg-surface p-4 space-y-4", className)}
    >
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Filters</span>
        </h2>
        <Button variant="ghost" size="sm" onClick={onReset}>
          Clear all
        </Button>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="filter-category" className="text-xs font-medium text-muted-foreground">
          Category
        </label>
        <select
          id="filter-category"
          value={values.categorySlug ?? ""}
          onChange={(e) => onChange({ ...values, categorySlug: e.target.value || undefined })}
          className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label htmlFor="filter-min-price" className="text-xs font-medium text-muted-foreground">
            Min price
          </label>
          <Input
            id="filter-min-price"
            type="number"
            min={0}
            placeholder="0"
            value={values.minPrice ?? ""}
            onChange={(e) => onChange({ ...values, minPrice: e.target.value || undefined })}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="filter-max-price" className="text-xs font-medium text-muted-foreground">
            Max price
          </label>
          <Input
            id="filter-max-price"
            type="number"
            min={0}
            placeholder="Any"
            value={values.maxPrice ?? ""}
            onChange={(e) => onChange({ ...values, maxPrice: e.target.value || undefined })}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm cursor-pointer">
        <input
          type="checkbox"
          checked={Boolean(values.inStockOnly)}
          onChange={(e) => onChange({ ...values, inStockOnly: e.target.checked })}
          className="h-4 w-4 rounded border-border accent-primary"
        />
        <span>In stock only</span>
      </label>
    </aside>
  );
}
