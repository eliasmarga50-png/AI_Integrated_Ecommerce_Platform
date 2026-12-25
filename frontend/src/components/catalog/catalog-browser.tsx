"use client";

import { useEffect, useMemo, useState } from "react";
import type { Category, PaginatedResponse, Product, ShopSummary } from "@/types";
import {
  fetchCatalogProducts,
  fetchCategories,
  fetchShops,
  type CatalogQueryParams,
} from "@/lib/api/catalog";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { useCatalogUrlFilters } from "@/hooks/use-catalog-url-filters";
import { ResponsiveProductGrid } from "@/components/marketplace/responsive-product-grid";
import { ProductCard } from "@/components/marketplace/product-card";
import { ProductListItem } from "@/components/catalog/product-list-item";
import { CatalogViewToggle, type CatalogViewMode } from "@/components/catalog/catalog-view-toggle";
import { CatalogSortSelect, type CatalogSortOption } from "@/components/catalog/catalog-sort";
import { CatalogFiltersSidebar } from "@/components/catalog/catalog-filters-sidebar";
import { MobileFilterDrawer } from "@/components/catalog/mobile-filter-drawer";
import { ActiveFilterChips } from "@/components/catalog/active-filter-chips";
import { Pagination } from "@/components/marketplace/pagination";
import { ErrorState } from "@/components/feedback/error-state";
import { EmptyState } from "@/components/feedback/empty-state";
import { ProductCardSkeleton } from "@/components/feedback/skeleton";

export interface CatalogBrowserProps {
  lockedCategorySlug?: string;
}

export function CatalogBrowser({ lockedCategorySlug }: CatalogBrowserProps) {
  const { filters, updateFilters, clearFilters } = useCatalogUrlFilters();
  const effectiveFilters: CatalogQueryParams = useMemo(
    () => (lockedCategorySlug ? { ...filters, category: lockedCategorySlug } : filters),
    [filters, lockedCategorySlug]
  );

  const [viewMode, setViewMode] = useState<CatalogViewMode>("grid");
  const [data, setData] = useState<PaginatedResponse<Product> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    void fetchCategories().then(setCategories).catch(() => setCategories([]));
    void fetchShops().then(setShops).catch(() => setShops([]));
  }, []);

  useEffect(() => {
    let active = true;
    fetchCatalogProducts(effectiveFilters)
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(getUserFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [effectiveFilters, reloadTick]);

  const products = data?.items ?? [];

  return (
    <main className="marketplace-container py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {lockedCategorySlug
              ? `Category: ${lockedCategorySlug.replace(/-/g, " ")}`
              : "Product Catalog"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {categories.length} categories &bull; {shops.length} active sellers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <MobileFilterDrawer
            filters={effectiveFilters}
            categories={categories}
            shops={shops}
            lockedCategorySlug={lockedCategorySlug}
            onUpdate={updateFilters}
            onClear={clearFilters}
          />
          <CatalogSortSelect
            value={(effectiveFilters.sort as CatalogSortOption) ?? "newest"}
            onChange={(sort) => updateFilters({ sort })}
          />
          <CatalogViewToggle
            mode={viewMode}
            onChange={setViewMode}
            totalCount={data?.total ?? 0}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="hidden lg:block">
          <CatalogFiltersSidebar
            filters={effectiveFilters}
            categories={categories}
            shops={shops}
            lockedCategorySlug={lockedCategorySlug}
            onUpdate={updateFilters}
            onClear={clearFilters}
          />
        </div>

        <div className="space-y-6">
          <ActiveFilterChips
            filters={effectiveFilters}
            lockedCategorySlug={lockedCategorySlug}
            onRemove={(key) => updateFilters({ [key]: undefined })}
            onClearAll={clearFilters}
          />
          {loading ? (
            <ResponsiveProductGrid>
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </ResponsiveProductGrid>
          ) : error ? (
            <ErrorState message={error} onRetry={() => setReloadTick((t) => t + 1)} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try adjusting your search or filter criteria."
            />
          ) : viewMode === "grid" ? (
            <ResponsiveProductGrid>
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </ResponsiveProductGrid>
          ) : (
            <div className="space-y-3">
              {products.map((product) => (
                <ProductListItem key={product.id} product={product} />
              ))}
            </div>
          )}

          {data && data.totalPages > 1 ? (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              onPageChange={(page) => updateFilters({ page })}
            />
          ) : null}
        </div>
      </div>
    </main>
  );
}
