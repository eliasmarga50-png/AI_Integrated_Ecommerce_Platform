"use client";

export type CatalogSortOption = "newest" | "price_asc" | "price_desc" | "popular";

export const SORT_OPTIONS: Array<{ value: CatalogSortOption; label: string }> = [
  { value: "newest", label: "Newest Arrivals" },
  { value: "popular", label: "Most Popular" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

export interface CatalogSortSelectProps {
  value?: CatalogSortOption;
  onChange: (sort: CatalogSortOption) => void;
}

export function CatalogSortSelect({ value = "newest", onChange }: CatalogSortSelectProps) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="catalog-sort" className="text-xs font-medium text-muted-foreground">
        Sort by
      </label>
      <select
        id="catalog-sort"
        value={value}
        onChange={(e) => onChange(e.target.value as CatalogSortOption)}
        className="h-9 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground"
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
