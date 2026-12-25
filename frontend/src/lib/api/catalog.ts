import { apiClient, API_ENDPOINTS } from "@/lib/api/config";
import type {
  Category,
  PaginatedResponse,
  Product,
  ProductDetail,
  ShopDetail,
  ShopSummary,
} from "@/types";

export interface CatalogQueryParams {
  q?: string;
  category?: string;
  brand?: string;
  attribute?: string;
  min_price?: string;
  max_price?: string;
  seller?: string;
  location?: string;
  in_stock?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "popular";
  page?: number;
  page_size?: number;
}

export interface SearchSuggestion {
  label: string;
  slug: string;
  href: string;
}

export async function fetchCatalogProducts(
  params: CatalogQueryParams
): Promise<PaginatedResponse<Product>> {
  return apiClient.get<PaginatedResponse<Product>>(API_ENDPOINTS.catalog.products, {
    params: {
      q: params.q,
      category: params.category,
      brand: params.brand,
      attribute: params.attribute,
      min_price: params.min_price,
      max_price: params.max_price,
      seller: params.seller,
      location: params.location,
      in_stock: params.in_stock ? "true" : undefined,
      sort: params.sort,
      page: params.page,
      page_size: params.page_size,
    },
  });
}

export async function fetchProductDetail(slug: string): Promise<ProductDetail> {
  return apiClient.get<ProductDetail>(`${API_ENDPOINTS.catalog.products}${encodeURIComponent(slug)}/`);
}

export async function fetchSearchSuggestions(query: string): Promise<SearchSuggestion[]> {
  if (query.trim().length < 2) return [];
  const res = await apiClient.get<{ suggestions: SearchSuggestion[] }>("/search/suggestions/", {
    params: { q: query.trim() },
  });
  return res.suggestions;
}

export async function fetchCategories(): Promise<Category[]> {
  const res = await apiClient.get<{ items: Category[] }>(API_ENDPOINTS.catalog.categories);
  return res.items;
}

export async function fetchShops(verifiedOnly?: boolean): Promise<ShopSummary[]> {
  const res = await apiClient.get<{ items: ShopSummary[] }>(API_ENDPOINTS.catalog.shops, {
    params: { verified: verifiedOnly ? "true" : undefined },
  });
  return res.items;
}

export async function fetchShopDetail(slug: string): Promise<ShopDetail> {
  return apiClient.get<ShopDetail>(`${API_ENDPOINTS.catalog.shops}${encodeURIComponent(slug)}/`);
}
