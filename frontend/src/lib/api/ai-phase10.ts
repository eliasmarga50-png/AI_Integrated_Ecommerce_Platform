import { API_BASE_URL, API_ENDPOINTS, apiClient } from "@/lib/api/config";
import type {
  AdminAnalyticsResponse,
  AdminModerationItem,
  SellerInsightsResponse,
  SellerListingAssistResponse,
} from "@/types";

export async function generateSellerListingAssist(payload: {
  title: string;
  notes?: string;
  description?: string;
  price?: string;
  hasImage?: boolean;
}): Promise<SellerListingAssistResponse> {
  return apiClient.post<SellerListingAssistResponse>(
    API_ENDPOINTS.ai.sellerListingAssist,
    payload,
  );
}

export async function fetchSellerAiInsights(
  lowStockThreshold = 5,
): Promise<SellerInsightsResponse> {
  return apiClient.get<SellerInsightsResponse>(API_ENDPOINTS.ai.sellerInsights, {
    params: { lowStockThreshold },
  });
}

export async function fetchAdminAiAnalytics(options?: {
  days?: number | "all";
  category?: string;
}): Promise<AdminAnalyticsResponse> {
  return apiClient.get<AdminAnalyticsResponse>(API_ENDPOINTS.ai.adminAnalytics, {
    params: {
      days: options?.days ?? 30,
      category: options?.category || undefined,
    },
  });
}

export function getAdminAnalyticsCsvUrl(options?: {
  days?: number | "all";
  category?: string;
}): string {
  const params = new URLSearchParams();
  if (options?.days !== undefined) params.set("days", String(options.days));
  if (options?.category) params.set("category", options.category);
  const qs = params.toString();
  return `${API_BASE_URL}${API_ENDPOINTS.ai.adminAnalyticsExport}${qs ? `?${qs}` : ""}`;
}

export async function fetchAdminModerationQueue(): Promise<{
  items: AdminModerationItem[];
}> {
  return apiClient.get<{ items: AdminModerationItem[] }>(
    API_ENDPOINTS.ai.adminModeration,
  );
}

export async function submitAdminModerationDecision(
  productId: number,
  decision: "approve" | "reject",
  note?: string,
): Promise<{
  productId: number;
  name: string;
  isAvailable: boolean;
  decision: string;
  approvedByHuman: boolean;
}> {
  return apiClient.post(
    `${API_ENDPOINTS.ai.adminModeration}${productId}/decision/`,
    { decision, note },
  );
}
