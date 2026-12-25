"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { CatalogQueryParams } from "@/lib/api/catalog";

export function parseCatalogSearchParams(params: URLSearchParams): CatalogQueryParams {
  const sortRaw = params.get("sort");
  const sort =
    sortRaw === "price_asc" || sortRaw === "price_desc" || sortRaw === "popular"
      ? sortRaw
      : "newest";
  const pageRaw = Number(params.get("page") || "1");

  return {
    q: params.get("q") || undefined,
    category: params.get("category") || undefined,
    brand: params.get("brand") || undefined,
    attribute: params.get("attribute") || undefined,
    min_price: params.get("min_price") || undefined,
    max_price: params.get("max_price") || undefined,
    seller: params.get("seller") || undefined,
    location: params.get("location") || undefined,
    in_stock: params.get("in_stock") === "true",
    sort,
    page: Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1,
    page_size: 12,
  };
}

export function buildCatalogQueryString(filters: CatalogQueryParams): string {
  const sp = new URLSearchParams();
  if (filters.q) sp.set("q", filters.q);
  if (filters.category) sp.set("category", filters.category);
  if (filters.brand) sp.set("brand", filters.brand);
  if (filters.attribute) sp.set("attribute", filters.attribute);
  if (filters.min_price) sp.set("min_price", filters.min_price);
  if (filters.max_price) sp.set("max_price", filters.max_price);
  if (filters.seller) sp.set("seller", filters.seller);
  if (filters.location) sp.set("location", filters.location);
  if (filters.in_stock) sp.set("in_stock", "true");
  if (filters.sort && filters.sort !== "newest") sp.set("sort", filters.sort);
  if (filters.page && filters.page > 1) sp.set("page", String(filters.page));
  return sp.toString();
}

export function useCatalogUrlFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = parseCatalogSearchParams(searchParams);

  const updateFilters = useCallback(
    (next: Partial<CatalogQueryParams>) => {
      const merged: CatalogQueryParams = {
        ...filters,
        ...next,
        page: next.page ?? 1,
      };
      const qs = buildCatalogQueryString(merged);
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [filters, pathname, router]
  );

  const clearFilters = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  return { filters, updateFilters, clearFilters };
}
