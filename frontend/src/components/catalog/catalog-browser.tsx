"use client";

import { useEffect, useState } from "react";
import type { Category, PaginatedResponse, Product, ShopSummary } from "@/types";
import {
  fetchCatalogProducts,
  fetchCategories,
  fetchShops,
  type CatalogQueryParams,
} from "@/lib/api/catalog";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { ResponsiveProductGrid } from "@/components/marketplace/responsive-product-grid";
import { ProductCard } from "@/components/marketplace/product-card";
import { ProductListItem } from "@/components/catalog/product-list-item";
import { CatalogViewToggle, type CatalogViewMode } from "@/components/catalog/catalog-view-toggle";
import { Pagination } from "@/components/marketplace/pagination";
import { ErrorState } from "@/components/feedback/error-state";
import { EmptyState } from "@/components/feedback/empty-state";
import { ProductCardSkeleton } from "@/components/feedback/skeleton";

export interface CatalogBrowserProps {
  lockedCategorySlug?: string;
}

export function CatalogBrowser({ lockedCategorySlug }: CatalogBrowserProps) {
  const [filters, setFilters] = useState<CatalogQueryParams>({
    category: lockedCategorySlug,
    sort: "newest",
    page: 1,
    page_size: 12,
  });
  const [viewMode, setViewMode] = useState<CatalogViewMode>("grid");
  const [data, setData] = useState<PaginatedResponse<Product> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchCategories().then(setCategories).catch(() => setCategories([]));
    void fetchShops().then(setShops).catch(() => setShops([]));
  }, []);

  useEffect(() => {
    let active = true;
    fetchCatalogProducts(filters)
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
  }, [filters]);

  const products = data?.items ?? [];

  return (
    <main className="marketplace-container py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {lockedCategorySlug ? `Category: ${lockedCategorySlug.replace(/-/g, " ")}` : "Product Catalog"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {categories.length} categories &bull; {shops.length} active sellers
          </p>
        </div>
        <CatalogViewToggle
          mode={viewMode}
          onChange={setViewMode}
          totalCount={data?.total ?? 0}
        />
      </div>

      {loading ? (
        <ResponsiveProductGrid>
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </ResponsiveProductGrid>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setFilters((prev) => ({ ...prev }))} />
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
          onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
        />
      ) : null}
    </main>
  );
}
