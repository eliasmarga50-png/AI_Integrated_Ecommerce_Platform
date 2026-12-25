"use client";

import type { Category, ShopSummary } from "@/types";
import type { CatalogQueryParams } from "@/lib/api/catalog";
import { CategoryFilter } from "@/components/catalog/filters/category-filter";
import { BrandFilter } from "@/components/catalog/filters/brand-filter";
import { AttributeFilter } from "@/components/catalog/filters/attribute-filter";
import { MinPriceFilter } from "@/components/catalog/filters/min-price-filter";
import { MaxPriceFilter } from "@/components/catalog/filters/max-price-filter";
import { SellerFilter } from "@/components/catalog/filters/seller-filter";
import { LocationFilter } from "@/components/catalog/filters/location-filter";
import { AvailabilityFilter } from "@/components/catalog/filters/availability-filter";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal } from "lucide-react";

export interface CatalogFiltersSidebarProps {
  filters: CatalogQueryParams;
  categories: Category[];
  shops: ShopSummary[];
  lockedCategorySlug?: string;
  onUpdate: (next: Partial<CatalogQueryParams>) => void;
  onClear: () => void;
}

export function CatalogFiltersSidebar({
  filters,
  categories,
  shops,
  lockedCategorySlug,
  onUpdate,
  onClear,
}: CatalogFiltersSidebarProps) {
  return (
    <aside
      aria-label="Catalog filters"
      className="rounded-xl border border-border bg-surface p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Filter Products</span>
        </h2>
        <Button variant="ghost" size="sm" onClick={onClear}>
          Clear all
        </Button>
      </div>

      {!lockedCategorySlug ? (
        <CategoryFilter
          categories={categories}
          value={filters.category}
          onChange={(category) => onUpdate({ category })}
        />
      ) : null}

      <BrandFilter value={filters.brand} onChange={(brand) => onUpdate({ brand })} />
      <AttributeFilter
        value={filters.attribute}
        onChange={(attribute) => onUpdate({ attribute })}
      />

      <div className="grid grid-cols-2 gap-2">
        <MinPriceFilter
          value={filters.min_price}
          onChange={(min_price) => onUpdate({ min_price })}
        />
        <MaxPriceFilter
          value={filters.max_price}
          onChange={(max_price) => onUpdate({ max_price })}
        />
      </div>

      <SellerFilter shops={shops} value={filters.seller} onChange={(seller) => onUpdate({ seller })} />
      <LocationFilter value={filters.location} onChange={(location) => onUpdate({ location })} />
      <AvailabilityFilter
        checked={Boolean(filters.in_stock)}
        onChange={(in_stock) => onUpdate({ in_stock })}
      />
    </aside>
  );
}
