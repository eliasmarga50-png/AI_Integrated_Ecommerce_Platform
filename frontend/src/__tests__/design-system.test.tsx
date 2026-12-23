import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { ProductCard } from "@/components/marketplace/product-card";
import { ResponsiveNav } from "@/components/navigation/responsive-nav";
import { getNavigationForRole } from "@/components/navigation/role-nav";
import { ApiError, getUserFriendlyErrorMessage, normalizeApiError } from "@/lib/api/errors";
import type { Product } from "@/types";

const SAMPLE_PRODUCT: Product = {
  id: "p1",
  name: "Yirgacheffe Roast",
  slug: "yirgacheffe-roast",
  description: "Single origin coffee",
  price: 450,
  originalPrice: 500,
  currency: "ETB",
  stock: 10,
  isAvailable: true,
  category: { id: "c1", name: "Coffee", slug: "coffee" },
  shop: { id: "s1", name: "Jimma Roasters", slug: "jimma-roasters", isVerified: true },
  images: [{ url: "/coffee.jpg", altText: "Coffee bag", isPrimary: true }],
  averageRating: 4.8,
  reviewCount: 24,
};

describe("Design System & Foundation", () => {
  it("renders Button loading state and disables interaction", () => {
    const onClick = vi.fn();
    render(
      <Button isLoading onClick={onClick}>
        Save
      </Button>
    );
    const btn = screen.getByRole("button", { name: /save/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
  });

  it("renders FormField validation error message", () => {
    render(
      <FormField id="email" label="Email" error="Email is required" required>
        <Input id="email" hasError />
      </FormField>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Email is required");
    expect(screen.getByLabelText(/email/i)).toHaveAttribute("aria-invalid", "true");
  });

  it("renders ProductCard with discount, rating, and add-to-cart callback", () => {
    const onAdd = vi.fn();
    render(<ProductCard product={SAMPLE_PRODUCT} onAddToCart={onAdd} />);
    expect(screen.getByText("Yirgacheffe Roast")).toBeInTheDocument();
    expect(screen.getByText("-10%")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /add yirgacheffe roast to cart/i }));
    expect(onAdd).toHaveBeenCalledWith(SAMPLE_PRODUCT);
  });

  it("filters role-aware navigation and toggles mobile drawer", () => {
    const sellerLinks = getNavigationForRole("seller");
    expect(sellerLinks.some((i) => i.href === "/dashboard/seller")).toBe(true);
    expect(sellerLinks.some((i) => i.href === "/dashboard/admin")).toBe(false);

    render(<ResponsiveNav items={sellerLinks} />);
    const toggle = screen.getByRole("button", { name: /open navigation menu/i });
    fireEvent.click(toggle);
    expect(screen.getByRole("navigation", { name: /mobile navigation/i })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("navigation", { name: /mobile navigation/i })).not.toBeInTheDocument();
  });

  it("normalizes API errors to user-friendly messages", () => {
    const err = normalizeApiError(403, { message: "Forbidden" });
    expect(err).toBeInstanceOf(ApiError);
    expect(getUserFriendlyErrorMessage(err)).toBe("You do not have permission to perform this action.");
  });
});
