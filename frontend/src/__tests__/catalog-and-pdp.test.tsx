import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  buildCatalogQueryString,
  parseCatalogSearchParams,
} from "@/hooks/use-catalog-url-filters";
import { ProductDetailView } from "@/components/product-detail/product-detail-view";
import { ProductComparisonTable } from "@/components/catalog/product-comparison-table";
import { ActiveFilterChips } from "@/components/catalog/active-filter-chips";
import type { ProductDetail } from "@/types";

const SAMPLE_DETAIL: ProductDetail = {
  id: "p1",
  name: "Yirgacheffe Beans",
  slug: "yirgacheffe-beans",
  description: "Single origin washed coffee.",
  price: 550,
  originalPrice: 650,
  currency: "ETB",
  stock: 4,
  isAvailable: true,
  brand: "Oromia Roasters",
  attributes: { Origin: "Gedeb", Weight: "1kg" },
  variations: [
    { sku: "YRG-500G", label: "500g", price: 300, stock: 5 },
    { sku: "YRG-1KG", label: "1kg", price: 550, stock: 4 },
  ],
  category: { id: "c1", name: "Coffee", slug: "coffee" },
  shop: {
    id: "s1",
    name: "Oromia Roasters",
    slug: "oromia-roasters",
    isVerified: true,
    locationCity: "Jimma",
  },
  images: [{ url: "/coffee.jpg", altText: "Coffee", isPrimary: true }],
  averageRating: 4.9,
  reviewCount: 1,
  reviews: [
    {
      id: "r1",
      authorName: "Abebe",
      rating: 5,
      title: "Rich aroma",
      comment: "Freshly roasted.",
      isEdited: false,
      createdAt: "2026-12-20T10:00:00Z",
    },
  ],
  relatedProducts: [],
};

describe("Catalog, Product Detail & Comparison", () => {
  it("parses and builds URL-synchronized catalog filters", () => {
    const sp = new URLSearchParams("category=coffee&min_price=100&in_stock=true&sort=price_asc&page=2");
    const parsed = parseCatalogSearchParams(sp);
    expect(parsed.category).toBe("coffee");
    expect(parsed.min_price).toBe("100");
    expect(parsed.in_stock).toBe(true);
    expect(parsed.sort).toBe("price_asc");
    expect(parsed.page).toBe(2);

    const qs = buildCatalogQueryString(parsed);
    expect(qs).toContain("category=coffee");
    expect(qs).toContain("in_stock=true");
  });

  it("renders active filter chips and triggers clear-all", () => {
    const onRemove = vi.fn();
    const onClearAll = vi.fn();
    render(
      <ActiveFilterChips
        filters={{ category: "coffee", min_price: "200", in_stock: true }}
        onRemove={onRemove}
        onClearAll={onClearAll}
      />
    );
    expect(screen.getByText("Category: coffee")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /clear all filters/i }));
    expect(onClearAll).toHaveBeenCalled();
  });

  it("renders product detail with stock guard, variations, specs, and reviews", () => {
    render(<ProductDetailView slug="yirgacheffe-beans" initialProduct={SAMPLE_DETAIL} />);
    expect(screen.getByRole("heading", { name: "Yirgacheffe Beans" })).toBeInTheDocument();
    expect(screen.getByText("Only 4 left")).toBeInTheDocument();
    expect(screen.getByText("Gedeb")).toBeInTheDocument();
    expect(screen.getByText("Rich aroma")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /add to cart/i }));
    expect(screen.getByRole("status")).toHaveTextContent("Added 1 × Yirgacheffe Beans to cart.");

    fireEvent.click(screen.getByRole("tab", { name: /questions/i }));
    expect(screen.getByLabelText(/ask a product question/i)).toBeInTheDocument();
  });

  it("renders side-by-side product comparison table", () => {
    const onRemove = vi.fn();
    render(<ProductComparisonTable products={[SAMPLE_DETAIL]} onRemove={onRemove} />);
    expect(screen.getByText("Yirgacheffe Beans")).toBeInTheDocument();
    expect(screen.getByText("ETB 550.00")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /remove/i }));
    expect(onRemove).toHaveBeenCalledWith("p1");
  });
});
