import { API_ENDPOINTS, apiClient } from "@/lib/api/config";
import type { Category, Product, ShopSummary } from "@/types";
import type { PromoBannerData } from "@/components/home/dynamic-promo-banners";

export interface HomepagePayload {
  stats: {
    productCount: number;
    shopCount: number;
  };
  cartCount: number;
  categories: Category[];
  featuredProducts: Product[];
  trendingProducts: Product[];
  bestSellingProducts: Product[];
  newArrivals: Product[];
  featuredShops: ShopSummary[];
  banners: PromoBannerData[];
}

export async function fetchHomepageData(): Promise<HomepagePayload> {
  return apiClient.get<HomepagePayload>(API_ENDPOINTS.homepage);
}
