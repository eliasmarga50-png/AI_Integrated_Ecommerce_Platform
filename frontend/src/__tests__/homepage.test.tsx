import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/lib/auth/auth-context";
import { MarketplaceHomepage } from "@/components/home/marketplace-homepage";
import type { HomepagePayload } from "@/lib/api/homepage";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
  }),
}));

const MOCK_HOMEPAGE_DATA: HomepagePayload = {
  stats: { productCount: 12, shopCount: 3 },
  cartCount: 4,
  categories: [
    { id: "c1", name: "Coffee & Tea", slug: "coffee-tea", description: "Jimma roasts" },
    { id: "c2", name: "Electronics", slug: "electronics", description: "Devices" },
  ],
  featuredProducts: [
    {
      id: "p1",
      name: "Yirgacheffe 1kg",
      slug: "yirgacheffe-1kg",
      description: "Organic coffee",
      price: 650,
      originalPrice: 800,
      currency: "ETB",
      stock: 15,
      isAvailable: true,
      category: { id: "c1", name: "Coffee & Tea", slug: "coffee-tea" },
      shop: { id: "s1", name: "Jimma Roasters", slug: "jimma-roasters", isVerified: true, locationCity: "Jimma" },
      images: [],
      averageRating: 4.9,
      reviewCount: 18,
    },
  ],
  trendingProducts: [],
  bestSellingProducts: [],
  newArrivals: [],
  featuredShops: [
    { id: "s1", name: "Jimma Roasters", slug: "jimma-roasters", isVerified: true, locationCity: "Jimma" },
  ],
  banners: [
    {
      id: "b1",
      eyebrow: "AI Assistant",
      title: "Shop smarter",
      description: "Grounded recommendations",
      ctaLabel: "Try AI",
      href: "/ai/assistant",
    },
  ],
};

function renderWithAuth(ui: React.ReactElement) {
  return render(<AuthProvider>{ui}</AuthProvider>);
}

describe("Marketplace Homepage Integration", () => {
  beforeEach(() => {
    pushMock.mockReset();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => ({ message: "Unauthorized" }),
      })
    );
  });

  it("renders dynamic categories, products, shops, and cart count", () => {
    renderWithAuth(<MarketplaceHomepage initialData={MOCK_HOMEPAGE_DATA} />);
    expect(screen.getAllByText("Coffee & Tea").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Yirgacheffe 1kg").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Jimma Roasters").length).toBeGreaterThan(0);
    expect(screen.getByTestId("cart-badge")).toHaveTextContent("4");
  });

  it("submits global search query to products catalog route", () => {
    renderWithAuth(<MarketplaceHomepage initialData={MOCK_HOMEPAGE_DATA} />);
    const input = screen.getByLabelText(/search products, brands, and shops/i);
    fireEvent.change(input, { target: { value: "coffee" } });
    fireEvent.submit(screen.getByRole("search"));
    expect(pushMock).toHaveBeenCalledWith("/products?q=coffee");
  });

  it("updates delivery location from modal", () => {
    renderWithAuth(<MarketplaceHomepage initialData={MOCK_HOMEPAGE_DATA} />);
    fireEvent.click(screen.getByRole("button", { name: /change delivery location/i }));
    fireEvent.click(screen.getByRole("button", { name: "Addis Ababa" }));
    expect(screen.getByText("Popular Near Addis Ababa")).toBeInTheDocument();
  });

  it("renders empty state when catalog has no items", () => {
    renderWithAuth(
      <MarketplaceHomepage
        initialData={{
          ...MOCK_HOMEPAGE_DATA,
          categories: [],
          featuredProducts: [],
          featuredShops: [],
        }}
      />
    );
    expect(screen.getByText("The marketplace catalog is warming up")).toBeInTheDocument();
  });
});
