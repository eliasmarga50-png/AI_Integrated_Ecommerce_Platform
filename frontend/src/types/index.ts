export type UserRole = "customer" | "seller" | "admin";

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role: UserRole;
  isVerified: boolean;
  avatarUrl?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface ShopSummary {
  id: string;
  name: string;
  slug: string;
  isVerified: boolean;
  locationCity?: string;
}

export interface ProductImage {
  url: string;
  altText: string;
  isPrimary: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  currency: "ETB" | "USD";
  stock: number;
  isAvailable: boolean;
  brand?: string;
  attributes?: Record<string, string>;
  variations?: Array<{
    sku: string;
    label: string;
    price: number;
    stock: number;
  }>;
  category: Category;
  shop?: ShopSummary;
  images: ProductImage[];
  averageRating: number;
  reviewCount: number;
}

export interface ProductReview {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  isEdited: boolean;
  createdAt: string;
}

export interface ProductDetail extends Product {
  reviews: ProductReview[];
  relatedProducts: Product[];
}

export interface ShopDetail extends ShopSummary {
  description: string;
  products: Product[];
}

export interface CartItemView {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  imageUrl?: string | null;
  unitPrice: number;
  previousPrice?: number | null;
  priceChanged: boolean;
  quantity: number;
  variantSku: string;
  stock: number;
  isAvailable: boolean;
  subtotal: number;
}

export interface SellerCartGroup {
  shopId: string | null;
  shopName: string;
  shopSlug: string | null;
  subtotal: number;
  items: CartItemView[];
}

export interface SavedCartItem {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  unitPrice: number;
  stock: number;
  isAvailable: boolean;
}

export interface StalePriceAlert {
  productId: string;
  productName: string;
  previousPrice: number;
  currentPrice: number;
}

export interface CartPayload {
  totalItems: number;
  currency: "ETB";
  deliveryMethod: "standard" | "express" | "pickup";
  appliedCoupon: string | null;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  sellerGroups: SellerCartGroup[];
  savedForLater: SavedCartItem[];
  stalePriceAlerts: StalePriceAlert[];
}

export interface SellerFulfillmentGroup {
  id: string;
  shopId: string | null;
  shopName: string;
  status: "pending" | "accepted" | "processing" | "dispatched" | "delivered" | "cancelled";
  subtotalAmount: number;
  deliveryFee: number;
  trackingCode: string;
  updatedAt: string;
}

export interface OrderRequestItem {
  id: string;
  requestType: "return" | "refund";
  reason: string;
  status: "submitted" | "approved" | "rejected";
  createdAt: string;
}

export interface FullOrderPayload {
  id: string;
  orderNumber: string;
  status: string;
  deliveryMethod: string;
  couponCode: string;
  subtotalAmount: number;
  discountAmount: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPhone: string;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    shopId: string | null;
    shopName: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
    variantSku: string;
  }>;
  fulfillmentGroups: SellerFulfillmentGroup[];
  requests: OrderRequestItem[];
  receiptIssuedAt?: string;
  customerEmail?: string;
}

export type PaymentGatewayCode = "chapa" | "telebirr" | "stripe" | "paypal";

export interface PaymentView {
  id: string;
  orderNumber: string;
  amount: number;
  currency: string;
  status: "pending" | "processing" | "completed" | "failed" | "refunded";
  gateway: PaymentGatewayCode;
  paymentMethod: string;
  transactionReference: string;
  gatewayReference?: string | null;
  createdAt: string;
  updatedAt: string;
  customerEmail?: string;
}

export interface SellerPayoutEntry {
  id: string;
  orderNumber: string;
  shopName: string;
  grossAmount: number;
  commissionRate?: number;
  commissionAmount: number;
  netPayoutAmount: number;
  status: "pending" | "settled" | "reversed";
  createdAt: string;
}

export interface DeliveryQuote {
  city: string;
  method: string;
  isServiceable: boolean;
  fee: number;
  estimatedDays: string;
}

export interface DeliveryAssignmentResult {
  orderNumber: string;
  provider: string;
  courierName: string;
  courierPhone: string;
  trackingCode: string;
  status: "pending" | "assigned" | "in_transit" | "delivered" | "failed";
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
  totalAmount: number;
  currency: string;
  createdAt: string;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  status: number;
  fieldErrors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AiVerifiedProductCard {
  id: number;
  name: string;
  slug: string;
  price: string;
  stock: number;
  inStock: boolean;
  category: string;
  shop: string;
  shopSlug: string;
  image: string | null;
  url: string;
}

export interface AiChatMessage {
  id?: number;
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
  products?: AiVerifiedProductCard[];
  intent?: string;
}

export interface AiChatResponse {
  reply: string;
  sessionId: string | null;
  products: AiVerifiedProductCard[];
  intent: string;
  grounded: boolean;
}

export interface AiChatHistoryResponse {
  sessionId: string | null;
  messages: AiChatMessage[];
}

export interface AiSearchResponse {
  query: string;
  results: AiVerifiedProductCard[];
  suggestions: string[];
}

export interface AiRecommendationItem {
  product: AiVerifiedProductCard;
  strategy: string;
  reason: string;
}

export interface AiRecommendationsResponse {
  items: AiRecommendationItem[];
}

export interface VisualSearchResultItem extends AiVerifiedProductCard {
  similarityScore: number;
}

export interface VisualSearchResponse {
  format: string;
  features: {
    width: number;
    height: number;
    aspectRatio: number;
    dominantColor: string;
    keywords: string[];
  };
  results: VisualSearchResultItem[];
}

export interface AiProductSummary {
  product: AiVerifiedProductCard;
  summary: string;
  highlights: string[];
  reviewCount: number;
  averageRating: number | null;
  grounded: boolean;
}

export interface SellerListingAssistResponse {
  requiresApproval: boolean;
  approved: boolean;
  suggestedTitle: string;
  suggestedDescription: string;
  suggestedKeywords: string[];
  suggestedCategory: {
    id: number;
    name: string;
    slug: string;
    confidence: string;
  } | null;
  qualityFeedback: {
    score: number;
    grade: string;
    feedback: string[];
  };
}

export interface SellerInsightsResponse {
  shop: {
    id: number;
    name: string;
    slug: string;
  };
  salesSummary: {
    revenue30d: number;
    unitsSold30d: number;
    orders30d: number;
    totalProducts: number;
  };
  topProducts: Array<{
    productId: number;
    name: string;
    unitsSold: number;
    revenue: number;
  }>;
  lowStockAlerts: Array<{
    productId: number;
    name: string;
    slug: string;
    stock: number;
    weeklyVelocity: number;
    recommendedRestockUnits: number;
  }>;
  pricingInsights: Array<{
    productId: number;
    name: string;
    currentPrice: number;
    categoryAveragePrice: number;
    variancePercent: number;
    guidance: string;
  }>;
  reviewSentiment: {
    totalReviews: number;
    counts: Record<string, number>;
    complaintSummaries: string[];
  };
  promotionalSuggestions: string[];
  aiUsage: {
    usedLast24h: number;
    dailyLimit: number;
    remaining: number;
    recentLogs: Array<{
      id: number;
      feature: string;
      provider: string;
      tokensUsed: number;
      createdAt: string;
    }>;
  };
}

export interface AdminAnalyticsResponse {
  filters: {
    days: number | null;
    categorySlug: string;
  };
  kpis: {
    gmv: number;
    totalOrders: number;
    activeOrders: number;
    cancelledOrders: number;
    searchCount: number;
    conversionRatePercent: number;
  };
  sellerPerformance: Array<{
    shopId: number;
    shopName: string;
    shopSlug: string;
    gmv: number;
    unitsSold: number;
    orderCount: number;
  }>;
  categoryPerformance: Array<{
    categoryId: number;
    categoryName: string;
    categorySlug: string;
    gmv: number;
    unitsSold: number;
  }>;
  supportIssueSummaries: Array<{
    reviewId: number;
    productName: string;
    rating: number;
    summary: string;
  }>;
  suspiciousActivityIndicators: Array<{
    type: string;
    severity: string;
    detail: string;
  }>;
  aiUsageMonitoring: {
    totalRequests: number;
    totalTokens: number;
    estimatedCostUsd: number;
    averageLatencyMs: number;
    byFeature: Array<{
      feature: string;
      requests: number;
      tokens: number;
    }>;
  };
  executiveSummary: string;
}

export interface AdminModerationItem {
  productId: number;
  name: string;
  slug: string;
  shopName: string;
  categoryName: string;
  price: number;
  isAvailable: boolean;
  aiFlags: string[];
  requiresHumanApproval: boolean;
}

export interface LoyaltySummaryResponse {
  pointsBalance: number;
  lifetimeEarned: number;
  transactions: Array<{
    id: number;
    type: "earn" | "redeem";
    points: number;
    reason: string;
    createdAt: string;
  }>;
}

export interface ReferralSummaryResponse {
  code: string;
  redemptionsCount: number;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  category: string;
  linkUrl: string;
  isRead: boolean;
  createdAt: string;
}

export interface UserLocalizationPreferences {
  language: "en" | "om" | "am";
  currency: string;
  preferredCity: string;
  marketingEmailConsent: boolean;
  marketingSmsConsent: boolean;
}

export interface ProductQuestionItem {
  id: number;
  question: string;
  askedBy: string;
  answer: string;
  answeredBy: string | null;
  answeredAt: string | null;
  createdAt: string;
}

export interface SupportTicketItem {
  id: number;
  subject: string;
  category: string;
  orderNumber: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  createdAt: string;
  messages: Array<{
    id: number;
    sender: string;
    body: string;
    createdAt: string;
  }>;
}
