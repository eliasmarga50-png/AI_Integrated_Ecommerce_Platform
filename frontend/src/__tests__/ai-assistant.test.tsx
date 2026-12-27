import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ChatAssistant } from "@/components/ai/chat-assistant";
import { ProductAiSummary } from "@/components/ai/product-ai-summary";
import { RecommendationsStrip } from "@/components/ai/recommendations-strip";
import { VisualSearchPanel } from "@/components/ai/visual-search-panel";

vi.mock("@/lib/api/ai", () => ({
  fetchAiChatHistory: vi.fn().mockResolvedValue({ sessionId: null, messages: [] }),
  sendAiChatMessage: vi.fn().mockResolvedValue({
    reply: "Here is an in-stock option under 3000 ETB.",
    sessionId: null,
    intent: "discovery",
    grounded: true,
    products: [
      {
        id: 1,
        name: "BlueWave Wireless Earbuds",
        slug: "bluewave-wireless-earbuds",
        price: "2400.00",
        stock: 15,
        inStock: true,
        category: "Audio",
        shop: "Addis Tech Hub",
        shopSlug: "addis-tech-hub",
        image: null,
        url: "/products/bluewave-wireless-earbuds/",
      },
    ],
  }),
  runVisualProductSearch: vi.fn().mockResolvedValue({
    format: "PNG",
    features: {
      width: 64,
      height: 64,
      aspectRatio: 1,
      dominantColor: "blue",
      keywords: ["blue"],
    },
    results: [
      {
        id: 1,
        name: "BlueWave Wireless Earbuds",
        slug: "bluewave-wireless-earbuds",
        price: "2400.00",
        stock: 15,
        inStock: true,
        category: "Audio",
        shop: "Addis Tech Hub",
        shopSlug: "addis-tech-hub",
        image: null,
        url: "/products/bluewave-wireless-earbuds/",
        similarityScore: 0.92,
      },
    ],
  }),
  fetchAiRecommendations: vi.fn().mockResolvedValue({
    items: [
      {
        strategy: "trending",
        reason: "Trending across the marketplace",
        product: {
          id: 2,
          name: "Aluminum Laptop Stand",
          slug: "aluminum-laptop-stand",
          price: "1800.00",
          stock: 20,
          inStock: true,
          category: "Electronics",
          shop: "Addis Tech Hub",
          shopSlug: "addis-tech-hub",
          image: null,
          url: "/products/aluminum-laptop-stand/",
        },
      },
    ],
  }),
  fetchAiProductSummary: vi.fn().mockResolvedValue({
    product: {
      id: 1,
      name: "BlueWave Wireless Earbuds",
      slug: "bluewave-wireless-earbuds",
      price: "2400.00",
      stock: 15,
      inStock: true,
      category: "Audio",
      shop: "Addis Tech Hub",
      shopSlug: "addis-tech-hub",
      image: null,
      url: "/products/bluewave-wireless-earbuds/",
    },
    summary: "BlueWave Wireless Earbuds is offered by Addis Tech Hub at ETB 2400.00.",
    highlights: ["Category: Audio", "In stock (15 units available)"],
    reviewCount: 1,
    averageRating: 5,
    grounded: true,
  }),
}));

describe("Phase 9 — AI Shopping Assistant & Intelligent Search UI", () => {
  it("sends a prompt and renders grounded product cards", async () => {
    render(<ChatAssistant />);
    const input = screen.getByLabelText(/ask ai shopping assistant/i);
    fireEvent.change(input, { target: { value: "earbuds under 3000 ETB" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText(/in-stock option under 3000 ETB/i)).toBeInTheDocument();
      expect(screen.getByText("BlueWave Wireless Earbuds")).toBeInTheDocument();
    });
  });

  it("validates unsupported visual search file types", () => {
    const { container } = render(<VisualSearchPanel />);
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const badFile = new File(["hello"], "notes.txt", { type: "text/plain" });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(screen.getByRole("alert")).toHaveTextContent(
      /please upload a jpg, png, or webp image/i,
    );
  });

  it("renders grounded recommendations with explanation text", async () => {
    render(<RecommendationsStrip />);
    await waitFor(() => {
      expect(screen.getByText("Aluminum Laptop Stand")).toBeInTheDocument();
      expect(screen.getByText("Trending across the marketplace")).toBeInTheDocument();
    });
  });

  it("renders AI product summary highlights", async () => {
    render(<ProductAiSummary slug="bluewave-wireless-earbuds" />);
    await waitFor(() => {
      expect(screen.getByText(/offered by Addis Tech Hub/i)).toBeInTheDocument();
      expect(screen.getByText("Category: Audio")).toBeInTheDocument();
    });
  });
});
