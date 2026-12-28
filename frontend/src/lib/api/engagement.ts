import { API_ENDPOINTS, apiClient } from "@/lib/api/config";
import type {
  LoyaltySummaryResponse,
  NotificationItem,
  ProductQuestionItem,
  ReferralSummaryResponse,
  SupportTicketItem,
  UserLocalizationPreferences,
} from "@/types";

export async function fetchLoyaltySummary(): Promise<LoyaltySummaryResponse> {
  return apiClient.get<LoyaltySummaryResponse>(API_ENDPOINTS.engagement.loyalty);
}

export async function redeemLoyaltyPoints(points: number): Promise<{
  pointsBalance: number;
  redeemedPoints: number;
  discountEtb: number;
}> {
  return apiClient.post(API_ENDPOINTS.engagement.loyalty, { points });
}

export async function fetchReferralSummary(): Promise<ReferralSummaryResponse> {
  return apiClient.get<ReferralSummaryResponse>(API_ENDPOINTS.engagement.referrals);
}

export async function redeemReferralCode(code: string): Promise<{
  redeemedCode: string;
  bonusPointsAwarded: number;
}> {
  return apiClient.post(API_ENDPOINTS.engagement.referrals, { code });
}

export async function fetchNotifications(): Promise<{
  unreadCount: number;
  items: NotificationItem[];
}> {
  return apiClient.get(API_ENDPOINTS.engagement.notifications);
}

export async function markNotificationsRead(notificationId?: number): Promise<{ updated: boolean }> {
  return apiClient.post(
    API_ENDPOINTS.engagement.notifications,
    notificationId ? { notificationId } : {},
  );
}

export async function fetchUserPreferences(): Promise<UserLocalizationPreferences> {
  return apiClient.get<UserLocalizationPreferences>(API_ENDPOINTS.engagement.preferences);
}

export async function updateUserPreferences(
  patch: Partial<UserLocalizationPreferences>,
): Promise<UserLocalizationPreferences> {
  return apiClient.patch<UserLocalizationPreferences>(
    API_ENDPOINTS.engagement.preferences,
    patch,
  );
}

export async function fetchShopFollowStatus(slug: string): Promise<{
  shopSlug: string;
  followerCount: number;
  isFollowing: boolean;
}> {
  return apiClient.get(`/shops/${encodeURIComponent(slug)}/follow/`);
}

export async function toggleShopFollow(slug: string): Promise<{
  shopSlug: string;
  followerCount: number;
  isFollowing: boolean;
}> {
  return apiClient.post(`/shops/${encodeURIComponent(slug)}/follow/`);
}

export async function fetchProductQuestions(slug: string): Promise<{
  items: ProductQuestionItem[];
}> {
  return apiClient.get(`/products/${encodeURIComponent(slug)}/questions/`);
}

export async function submitProductQuestion(
  slug: string,
  question: string,
): Promise<ProductQuestionItem> {
  return apiClient.post(`/products/${encodeURIComponent(slug)}/questions/`, {
    question,
  });
}

export async function fetchSupportTickets(): Promise<{
  items: SupportTicketItem[];
}> {
  return apiClient.get(API_ENDPOINTS.engagement.supportTickets);
}

export async function createSupportTicket(payload: {
  subject: string;
  message: string;
  orderNumber?: string;
  category?: string;
}): Promise<{ id: number; subject: string; status: string; createdAt: string }> {
  return apiClient.post(API_ENDPOINTS.engagement.supportTickets, payload);
}
