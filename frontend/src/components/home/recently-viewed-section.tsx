"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/types";
import { ProductShelf } from "@/components/home/product-shelf";

const STORAGE_KEY = "zemamarket_recently_viewed";

export interface RecentlyViewedSectionProps {
  fallbackProducts?: Product[];
  onAddToCart?: (product: Product) => void;
}

export function RecentlyViewedSection({
  fallbackProducts = [],
  onAddToCart,
}: RecentlyViewedSectionProps) {
  const [items, setItems] = useState<Product[]>(fallbackProducts);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Product[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems(parsed.slice(0, 4));
        }
      }
    } catch {
      // Ignore malformed local storage
    }
  }, []);

  if (items.length === 0) return null;

  return (
    <ProductShelf
      id="recently-viewed-heading"
      title="Recently Viewed"
      subtitle="Pick up where you left off"
      viewAllHref="/products"
      products={items}
      onAddToCart={onAddToCart}
    />
  );
}
