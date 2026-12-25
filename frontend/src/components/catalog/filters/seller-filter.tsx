"use client";

import type { ShopSummary } from "@/types";

export interface SellerFilterProps {
  shops: ShopSummary[];
  value?: string;
  onChange: (sellerSlug?: string) => void;
}

export function SellerFilter({ shops, value = "", onChange }: SellerFilterProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="catalog-filter-seller" className="text-xs font-medium text-muted-foreground">
        Seller / Storefront
      </label>
      <select
        id="catalog-filter-seller"
        value={value}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
      >
        <option value="">All sellers</option>
        {shops.map((shop) => (
          <option key={shop.slug} value={shop.slug}>
            {shop.name}
          </option>
        ))}
      </select>
    </div>
  );
}
