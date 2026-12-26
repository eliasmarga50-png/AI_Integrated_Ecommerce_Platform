import type { Product } from "@/types";

export interface GuestCartItem {
  productId: string;
  productSlug: string;
  productName: string;
  unitPrice: number;
  shopId: string | null;
  shopName: string;
  quantity: number;
  variantSku?: string;
}

const GUEST_CART_KEY = "zemamarket_guest_cart";

export function readGuestCart(): GuestCartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as GuestCartItem[]) : [];
  } catch {
    return [];
  }
}

export function writeGuestCart(items: GuestCartItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

export function addToGuestCart(product: Product, quantity: number = 1, variantSku: string = ""): GuestCartItem[] {
  const current = readGuestCart();
  const idx = current.findIndex((i) => i.productId === product.id);
  if (idx >= 0 && current[idx]) {
    const existing = current[idx];
    const nextQty = Math.min(product.stock, existing.quantity + quantity);
    current[idx] = { ...existing, quantity: nextQty, variantSku: variantSku || existing.variantSku };
  } else {
    current.push({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      unitPrice: product.price,
      shopId: product.shop?.id ?? null,
      shopName: product.shop?.name ?? "ZemaMarket Direct",
      quantity: Math.min(product.stock, Math.max(1, quantity)),
      variantSku,
    });
  }
  writeGuestCart(current);
  return current;
}

export function clearGuestCart(): void {
  writeGuestCart([]);
}
