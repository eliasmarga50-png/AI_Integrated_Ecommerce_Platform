"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import type { Product } from "@/types";
import { ResponsiveProductGrid } from "@/components/marketplace/responsive-product-grid";
import { ProductCard } from "@/components/marketplace/product-card";
import { EmptyState } from "@/components/feedback/empty-state";

const WISHLIST_KEY = "zemamarket_wishlist";
const EMPTY: Product[] = [];
let rawCache: string | null = null;
let parsedCache: Product[] = EMPTY;

function subscribe(cb: () => void): () => void {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

function getSnapshot(): Product[] {
  try {
    const raw = window.localStorage.getItem(WISHLIST_KEY);
    if (raw === rawCache) return parsedCache;
    rawCache = raw;
    parsedCache = raw ? (JSON.parse(raw) as Product[]) : EMPTY;
  } catch {
    parsedCache = EMPTY;
  }
  return Array.isArray(parsedCache) ? parsedCache : EMPTY;
}

export default function WishlistPage() {
  const items = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);

  return (
    <main className="marketplace-container py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Wishlist</h1>
        <p className="text-sm text-muted-foreground">Products you saved to revisit or purchase later.</p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Tap the heart icon on any product to save it here."
          action={
            <Link
              href="/products"
              className="inline-flex min-h-[40px] items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >
              Discover Products
            </Link>
          }
        />
      ) : (
        <ResponsiveProductGrid>
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </ResponsiveProductGrid>
      )}
    </main>
  );
}
