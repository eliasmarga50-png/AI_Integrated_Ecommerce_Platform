import { apiClient, API_ENDPOINTS } from "@/lib/api/config";
import type {
  AiChatHistoryResponse,
  AiChatResponse,
  AiProductSummary,
  AiRecommendationsResponse,
  AiSearchResponse,
  VisualSearchResponse,
} from "@/types";

export async function sendAiChatMessage(
  message: string,
  sessionId?: string | null,
): Promise<AiChatResponse> {
  return apiClient.post<AiChatResponse>(API_ENDPOINTS.ai.chat, {
    message,
    ...(sessionId !== undefined && sessionId !== null ? { sessionId } : {}),
  });
}

export async function fetchAiChatHistory(
  sessionId?: string | null,
): Promise<AiChatHistoryResponse> {
  return apiClient.get<AiChatHistoryResponse>(API_ENDPOINTS.ai.chatHistory, {
    params: sessionId ? { sessionId } : undefined,
  });
}

export async function runAiSearch(
  query: string,
  limit = 12,
): Promise<AiSearchResponse> {
  return apiClient.get<AiSearchResponse>(API_ENDPOINTS.ai.search, {
    params: { q: query, limit },
  });
}

export async function fetchAiRecommendations(options?: {
  productSlug?: string;
  limit?: number;
}): Promise<AiRecommendationsResponse> {
  return apiClient.get<AiRecommendationsResponse>(
    API_ENDPOINTS.ai.recommendations,
    {
      params: {
        productSlug: options?.productSlug,
        limit: options?.limit ?? 8,
      },
    },
  );
}

export async function runVisualProductSearch(
  file: File,
  hint?: string,
  limit = 8,
): Promise<VisualSearchResponse> {
  const formData = new FormData();
  formData.append("image", file);
  if (hint?.trim()) {
    formData.append("hint", hint.trim());
  }
  formData.append("limit", String(limit));

  return apiClient.post<VisualSearchResponse>(
    API_ENDPOINTS.ai.visualSearch,
    formData,
  );
}

export async function fetchAiProductSummary(
  slug: string,
): Promise<AiProductSummary> {
  return apiClient.get<AiProductSummary>(
    `${API_ENDPOINTS.ai.summary}${encodeURIComponent(slug)}/`,
  );
}
