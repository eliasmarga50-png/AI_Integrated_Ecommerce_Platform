"use client";

import type { Category } from "@/types";

export interface CategoryFilterProps {
  categories: Category[];
  value?: string;
  onChange: (slug?: string) => void;
}

export function CategoryFilter({ categories, value = "", onChange }: CategoryFilterProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="catalog-filter-category" className="text-xs font-medium text-muted-foreground">
        Category
      </label>
      <select
        id="catalog-filter-category"
        value={value}
        onChange={(e) => onChange(e.target.value || undefined)}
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
  );
}
