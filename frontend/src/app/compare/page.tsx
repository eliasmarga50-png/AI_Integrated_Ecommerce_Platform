"use client";

import { useSyncExternalStore } from "react";
import type { Product } from "@/types";
import { ProductComparisonTable } from "@/components/catalog/product-comparison-table";

const COMPARE_KEY = "zemamarket_compare_products";
const EMPTY: Product[] = [];
let rawCache: string | null = null;
let parsedCache: Product[] = EMPTY;

function subscribe(cb: () => void): () => void {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

function getSnapshot(): Product[] {
  try {
    const raw = window.localStorage.getItem(COMPARE_KEY);
    if (raw === rawCache) return parsedCache;
    rawCache = raw;
    if (raw) {
      const parsed = JSON.parse(raw) as Product[];
      parsedCache = Array.isArray(parsed) ? parsed.slice(0, 4) : EMPTY;
    } else {
      parsedCache = EMPTY;
    }
  } catch {
    parsedCache = EMPTY;
  }
  return parsedCache;
}

export default function CompareProductsPage() {
  const products = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);

  const handleRemove = (id: string) => {
    const next = products.filter((p) => p.id !== id);
    window.localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("storage"));
  };

  return (
    <main className="marketplace-container py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Compare Products</h1>
        <p className="text-sm text-muted-foreground">
          Evaluate pricing, stock, ratings, and seller details side-by-side.
        </p>
      </div>
      <ProductComparisonTable products={products} onRemove={handleRemove} />
    </main>
  );
}
