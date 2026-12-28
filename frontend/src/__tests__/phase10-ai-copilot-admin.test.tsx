import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SellerAiCopilot } from "@/components/dashboard/seller/ai-seller-copilot";
import { AdminAiAnalyticsPanel } from "@/components/dashboard/admin/ai-admin-analytics";

const mockModerationDecision = vi.fn().mockResolvedValue({
  productId: 9,
  name: "Beta Counterfeit Mug",
  isAvailable: false,
  decision: "reject",
  approvedByHuman: true,
});

vi.mock("@/lib/api/ai-phase10", () => ({
  fetchSellerAiInsights: vi.fn().mockResolvedValue({
    shop: { id: 1, name: "Alpha Electronics", slug: "alpha-electronics" },
    salesSummary: { revenue30d: 1500, unitsSold30d: 1, orders30d: 1, totalProducts: 1 },
    topProducts: [],
    lowStockAlerts: [
      {
        productId: 1,
        name: "Alpha Wireless Mouse",
        slug: "alpha-wireless-mouse",
        stock: 3,
        weeklyVelocity: 1,
        recommendedRestockUnits: 10,
      },
    ],
    pricingInsights: [],
    reviewSentiment: {
      totalReviews: 1,
      counts: { positive: 0, neutral: 0, negative: 1 },
      complaintSummaries: ["Alpha Wireless Mouse: Battery arrived damaged."],
    },
    promotionalSuggestions: ["Replenish Alpha Wireless Mouse before promoting."],
    aiUsage: { usedLast24h: 1, dailyLimit: 60, remaining: 59, recentLogs: [] },
  }),
  generateSellerListingAssist: vi.fn().mockResolvedValue({
    requiresApproval: true,
    approved: false,
    suggestedTitle: "USB-C Mechanical Keyboard — Electronics Edition",
    suggestedDescription: "Hot-swappable switches with aluminum frame.",
    suggestedKeywords: ["electronics", "keyboard"],
    suggestedCategory: { id: 1, name: "Electronics", slug: "electronics", confidence: "high" },
    qualityFeedback: { score: 85, grade: "strong", feedback: [] },
  }),
  fetchAdminAiAnalytics: vi.fn().mockResolvedValue({
    filters: { days: 30, categorySlug: "" },
    kpis: {
      gmv: 1500,
      totalOrders: 1,
      activeOrders: 1,
      cancelledOrders: 0,
      searchCount: 2,
      conversionRatePercent: 50,
    },
    sellerPerformance: [],
    categoryPerformance: [],
    supportIssueSummaries: [],
    suspiciousActivityIndicators: [],
    aiUsageMonitoring: {
      totalRequests: 3,
      totalTokens: 120,
      estimatedCostUsd: 0.0001,
      averageLatencyMs: 12.5,
      byFeature: [],
    },
    executiveSummary: "GMV stands at ETB 1500.00 across 1 active orders.",
  }),
  fetchAdminModerationQueue: vi.fn().mockResolvedValue({
    items: [
      {
        productId: 9,
        name: "Beta Counterfeit Mug",
        slug: "beta-counterfeit-mug",
        shopName: "Beta Home Store",
        categoryName: "Home",
        price: 450,
        isAvailable: true,
        aiFlags: ["Contains flagged keyword 'counterfeit'"],
        requiresHumanApproval: true,
      },
    ],
  }),
  submitAdminModerationDecision: (...args: unknown[]) => mockModerationDecision(...args),
  getAdminAnalyticsCsvUrl: vi.fn().mockReturnValue("/api/v1/ai/admin/analytics/export/?days=30"),
}));

describe("Phase 10 — AI Seller Copilot & Admin Analytics UI", () => {
  it("generates seller listing draft requiring explicit seller approval", async () => {
    render(<SellerAiCopilot />);
    await waitFor(() => {
      expect(screen.getByText(/AI Quota: 59\/60 left today/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/product idea or title/i), {
      target: { value: "USB-C Mechanical Keyboard" },
    });
    fireEvent.click(screen.getByRole("button", { name: /generate draft/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Draft Suggestion \(Requires Seller Approval\)/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText("USB-C Mechanical Keyboard — Electronics Edition"),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /approve draft/i }));
    expect(
      screen.getByText(/Draft approved for your product form/i),
    ).toBeInTheDocument();
  });

  it("renders admin KPIs, CSV export link, and human moderation approval actions", async () => {
    render(<AdminAiAnalyticsPanel />);
    await waitFor(() => {
      expect(screen.getByText("ETB 1500.00")).toBeInTheDocument();
      expect(screen.getByText("Beta Counterfeit Mug")).toBeInTheDocument();
    });

    expect(screen.getByRole("link", { name: /export csv/i })).toHaveAttribute(
      "href",
      "/api/v1/ai/admin/analytics/export/?days=30",
    );

    fireEvent.click(screen.getByRole("button", { name: /reject/i }));
    await waitFor(() => {
      expect(mockModerationDecision).toHaveBeenCalledWith(9, "reject");
    });
  });
});
