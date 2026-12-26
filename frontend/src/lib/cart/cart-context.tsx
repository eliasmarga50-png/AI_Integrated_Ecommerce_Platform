"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartPayload, Product } from "@/types";
import { useAuth } from "@/hooks/use-auth";
import {
  addToCartApi,
  clearCartApi,
  fetchCart,
  removeCartItemApi,
  syncGuestCartApi,
  updateCartItemApi,
} from "@/lib/api/cart";
import { addToGuestCart, clearGuestCart, readGuestCart } from "@/lib/cart/guest-cart";

export interface CartContextValue {
  cart: CartPayload | null;
  totalItems: number;
  isLoading: boolean;
  refreshCart: () => Promise<void>;
  addItem: (product: Product, quantity?: number, variantSku?: string) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  toggleSaveForLater: (productId: string, savedForLater: boolean) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearAll: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState<CartPayload | null>(null);
  const [guestCount, setGuestCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      const guestItems = readGuestCart();
      setGuestCount(guestItems.reduce((sum, i) => sum + i.quantity, 0));
      setCart(null);
      return;
    }
    setIsLoading(true);
    try {
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        const synced = await syncGuestCartApi(
          guestItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            variantSku: i.variantSku,
          }))
        );
        clearGuestCart();
        setCart(synced);
      } else {
        const next = await fetchCart();
        setCart(next);
      }
      setGuestCount(0);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      return () => {
        active = false;
      };
    }
    const guestItems = readGuestCart();
    const request =
      guestItems.length > 0
        ? syncGuestCartApi(
            guestItems.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              variantSku: i.variantSku,
            }))
          ).then((synced) => {
            clearGuestCart();
            return synced;
          })
        : fetchCart();

    request
      .then((next) => {
        if (active) {
          setCart(next);
          setGuestCount(0);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const addItem = useCallback(
    async (product: Product, quantity: number = 1, variantSku: string = "") => {
      if (!isAuthenticated) {
        const updated = addToGuestCart(product, quantity, variantSku);
        setGuestCount(updated.reduce((sum, i) => sum + i.quantity, 0));
        return;
      }
      const next = await addToCartApi(product.id, quantity, variantSku);
      setCart(next);
    },
    [isAuthenticated]
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      if (!isAuthenticated) return;
      const next = await updateCartItemApi(productId, { quantity });
      setCart(next);
    },
    [isAuthenticated]
  );

  const toggleSaveForLater = useCallback(
    async (productId: string, savedForLater: boolean) => {
      if (!isAuthenticated) return;
      const next = await updateCartItemApi(productId, { savedForLater });
      setCart(next);
    },
    [isAuthenticated]
  );

  const removeItem = useCallback(
    async (productId: string) => {
      if (!isAuthenticated) return;
      const next = await removeCartItemApi(productId);
      setCart(next);
    },
    [isAuthenticated]
  );

  const clearAll = useCallback(async () => {
    if (!isAuthenticated) {
      clearGuestCart();
      setGuestCount(0);
      return;
    }
    const next = await clearCartApi();
    setCart(next);
  }, [isAuthenticated]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      totalItems: isAuthenticated ? (cart?.totalItems ?? 0) : guestCount,
      isLoading,
      refreshCart,
      addItem,
      updateQuantity,
      toggleSaveForLater,
      removeItem,
      clearAll,
    }),
    [
      cart,
      isAuthenticated,
      guestCount,
      isLoading,
      refreshCart,
      addItem,
      updateQuantity,
      toggleSaveForLater,
      removeItem,
      clearAll,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return ctx;
}
