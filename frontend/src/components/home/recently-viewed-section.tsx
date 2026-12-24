"use client";

import { useSyncExternalStore } from "react";
import type { Product } from "@/types";
import { ProductShelf } from "@/components/home/product-shelf";

const STORAGE_KEY = "zemamarket_recently_viewed";
const EMPTY_PRODUCTS: Product[] = [];
let cachedRaw: string | null = null;
let cachedParsed: Product[] = EMPTY_PRODUCTS;

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot(): Product[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (raw) {
      const parsed = JSON.parse(raw) as Product[];
      cachedParsed = Array.isArray(parsed) ? parsed.slice(0, 4) : EMPTY_PRODUCTS;
    } else {
      cachedParsed = EMPTY_PRODUCTS;
    }
  } catch {
    cachedParsed = EMPTY_PRODUCTS;
  }
  return cachedParsed;
}

function getServerSnapshot(): Product[] {
  return EMPTY_PRODUCTS;
}

export interface RecentlyViewedSectionProps {
  fallbackProducts?: Product[];
  onAddToCart?: (product: Product) => void;
}

export function RecentlyViewedSection({
  fallbackProducts = [],
  onAddToCart,
}: RecentlyViewedSectionProps) {
  const stored = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const items = stored.length > 0 ? stored : fallbackProducts;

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
