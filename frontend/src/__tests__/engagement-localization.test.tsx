import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { LoyaltyReferralPanel } from "@/components/engagement/loyalty-referral-panel";
import { ProductQaSection } from "@/components/engagement/product-qa-section";
import { SupportTicketsPanel } from "@/components/engagement/support-tickets-panel";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { formatEtbCurrency } from "@/lib/i18n/dictionaries";
import { I18nProvider } from "@/lib/i18n/i18n-context";

vi.mock("@/lib/api/engagement", () => ({
  updateUserPreferences: vi.fn().mockResolvedValue({
    language: "om",
    currency: "ETB",
    preferredCity: "Addis Ababa",
    marketingEmailConsent: false,
    marketingSmsConsent: false,
  }),
  fetchLoyaltySummary: vi.fn().mockResolvedValue({
    pointsBalance: 120,
    lifetimeEarned: 200,
    transactions: [],
  }),
  fetchReferralSummary: vi.fn().mockResolvedValue({
    code: "ABEB-1234",
    redemptionsCount: 1,
  }),
  redeemLoyaltyPoints: vi.fn().mockResolvedValue({
    pointsBalance: 70,
    redeemedPoints: 50,
    discountEtb: 50,
  }),
  redeemReferralCode: vi.fn().mockResolvedValue({
    redeemedCode: "FRIEND-99",
    bonusPointsAwarded: 100,
  }),
  fetchNotifications: vi.fn().mockResolvedValue({
    unreadCount: 1,
    items: [
      {
        id: 1,
        title: "Price drop alert",
        message: "Solar Power Bank dropped to ETB 1750.00.",
        category: "price_drop",
        linkUrl: "/products/solar-power-bank",
        isRead: false,
        createdAt: "2026-12-28T00:00:00Z",
      },
    ],
  }),
  markNotificationsRead: vi.fn().mockResolvedValue({ updated: true }),
  fetchProductQuestions: vi.fn().mockResolvedValue({ items: [] }),
  submitProductQuestion: vi.fn().mockResolvedValue({
    id: 10,
    question: "Does it include a warranty?",
    askedBy: "tester",
    answer: "",
    answeredBy: null,
    answeredAt: null,
    createdAt: "2026-12-28T00:00:00Z",
  }),
  fetchSupportTickets: vi.fn().mockResolvedValue({ items: [] }),
  createSupportTicket: vi.fn().mockResolvedValue({
    id: 5,
    subject: "Late shipment",
    status: "open",
    createdAt: "2026-12-28T00:00:00Z",
  }),
}));

describe("Marketplace Engagement & Localization", () => {
  it("formats ETB currency consistently", () => {
    const formatted = formatEtbCurrency(1500, "en");
    expect(formatted).toMatch(/1,500\.00/);
    expect(formatted).toMatch(/ETB/);
  });

  it("switches language between English, Afaan Oromo, and Amharic", async () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
        <LoyaltyReferralPanel />
      </I18nProvider>,
    );

    const select = screen.getByLabelText(/select marketplace language/i);
    fireEvent.change(select, { target: { value: "om" } });
    await waitFor(() => {
      expect(screen.getByText("Qabxii Amanamummaa")).toBeInTheDocument();
    });

    fireEvent.change(select, { target: { value: "am" } });
    await waitFor(() => {
      expect(screen.getByText("የታማኝነት ነጥቦች")).toBeInTheDocument();
    });
  });

  it("renders notifications bell and allows marking as read", async () => {
    render(<NotificationBell />);
    await waitFor(() => {
      expect(screen.getByText("1")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /notifications/i }));
    expect(screen.getByText("Price drop alert")).toBeInTheDocument();
  });

  it("submits product question and support ticket", async () => {
    render(
      <I18nProvider>
        <ProductQaSection slug="solar-power-bank" />
        <SupportTicketsPanel />
      </I18nProvider>,
    );

    const qInput = screen.getByLabelText(/ask a question about this product/i);
    fireEvent.change(qInput, { target: { value: "Does it include a warranty?" } });
    fireEvent.click(screen.getByRole("button", { name: /ask question/i }));
    await waitFor(() => {
      expect(screen.getByText(/Does it include a warranty\?/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/support ticket subject/i), {
      target: { value: "Late shipment" },
    });
    fireEvent.change(screen.getByLabelText(/support ticket message/i), {
      target: { value: "Please check courier status." },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit ticket/i }));
    await waitFor(() => {
      expect(screen.getByText(/support ticket submitted/i)).toBeInTheDocument();
    });
  });
});
