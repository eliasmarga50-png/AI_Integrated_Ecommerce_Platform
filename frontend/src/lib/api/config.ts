import { TypedApiClient } from "@/lib/api/client";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "http://127.0.0.1:8000/api/v1";

export const API_ENDPOINTS = {
  homepage: "/homepage/",
  auth: {
    login: "/auth/login/",
    register: "/auth/register/",
    logout: "/auth/logout/",
    me: "/auth/me/",
    refresh: "/auth/refresh/",
  },
  catalog: {
    products: "/products/",
    categories: "/categories/",
    shops: "/shops/",
  },
  cart: {
    detail: "/cart/",
    add: "/cart/add/",
    update: "/cart/update/",
    remove: "/cart/remove/",
  },
  orders: {
    list: "/orders/",
    checkout: "/orders/checkout/",
  },
  engagement: {
    wishlist: "/wishlist/",
    coupons: "/coupons/",
    couponRedeem: "/coupons/redeem/",
    promotions: "/promotions/",
    loyalty: "/loyalty/",
    referrals: "/referrals/",
    notifications: "/notifications/",
    notificationPreferences: "/notifications/preferences/",
    alertWatch: "/alerts/watch/",
    preferences: "/preferences/",
    supportTickets: "/support/tickets/",
  },
  ai: {
    chat: "/ai/chat/",
    chatHistory: "/ai/chat/history/",
    search: "/ai/search/",
    recommendations: "/ai/recommendations/",
    visualSearch: "/ai/visual-search/",
    summary: "/ai/summary/",
    sellerListingAssist: "/ai/seller/listing-assist/",
    sellerInsights: "/ai/seller/insights/",
    adminAnalytics: "/ai/admin/analytics/",
    adminAnalyticsExport: "/ai/admin/analytics/export/",
    adminModeration: "/ai/admin/moderation/",
  },
} as const;

let accessTokenRef: string | null = null;

export function setApiAccessToken(token: string | null): void {
  accessTokenRef = token;
}

export const apiClient = new TypedApiClient(API_BASE_URL, () => accessTokenRef);
