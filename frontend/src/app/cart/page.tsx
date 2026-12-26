"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/lib/cart/cart-context";
import { previewCouponApi } from "@/lib/api/cart";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { readGuestCart } from "@/lib/cart/guest-cart";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/feedback/empty-state";
import { SellerCartGroupCard } from "@/components/cart/seller-cart-group";
import { StalePriceAlertBanner } from "@/components/cart/stale-price-alert";
import { CouponPreview } from "@/components/cart/coupon-preview";
import { CartSummaryCard } from "@/components/cart/cart-summary";
import { SavedForLaterSection } from "@/components/cart/saved-for-later";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export default function CartPage() {
  const { isAuthenticated } = useAuth();
  const { cart, updateQuantity, toggleSaveForLater, removeItem, clearAll, refreshCart } = useCart();
  const [couponError, setCouponError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [previewCart, setPreviewCart] = useState(cart);

  const activeCart = previewCart ?? cart;
  const guestItems = !isAuthenticated ? readGuestCart() : [];

  const handleApplyCoupon = async (code: string) => {
    setCouponError(null);
    try {
      const next = await previewCouponApi(code, activeCart?.deliveryMethod ?? "standard");
      setPreviewCart(next);
    } catch (err) {
      setCouponError(getUserFriendlyErrorMessage(err));
    }
  };

  const runAction = async (fn: () => Promise<void>) => {
    setActionError(null);
    setPreviewCart(null);
    try {
      await fn();
    } catch (err) {
      setActionError(getUserFriendlyErrorMessage(err));
    }
  };

  if (!isAuthenticated) {
    return (
      <main className="marketplace-container py-8 space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Shopping Cart</h1>
        {guestItems.length === 0 ? (
          <EmptyState
            title="Your cart is empty"
            description="Browse products or sign in to sync your saved cart."
            action={
              <Link
                href="/products"
                className="inline-flex min-h-[40px] items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
              >
                Browse Products
              </Link>
            }
          />
        ) : (
          <div className="rounded-xl border border-border bg-surface p-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              You have <strong>{guestItems.reduce((s, i) => s + i.quantity, 0)}</strong> item(s) in
              your guest cart. Sign in to sync with multi-vendor checkout.
            </p>
            <div className="flex gap-3">
              <Link
                href="/login"
                className="inline-flex min-h-[40px] items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
              >
                Sign in to Checkout
              </Link>
              <Button variant="outline" onClick={() => void clearAll()}>
                Clear Guest Cart
              </Button>
            </div>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="marketplace-container py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Shopping Cart</h1>
        {activeCart && activeCart.sellerGroups.length > 0 ? (
          <Button variant="outline" size="sm" onClick={() => void runAction(clearAll)}>
            Clear Cart
          </Button>
        ) : null}
      </div>

      {actionError ? <NotificationBanner variant="error" title="Cart update failed" message={actionError} /> : null}
      {activeCart ? <StalePriceAlertBanner alerts={activeCart.stalePriceAlerts} /> : null}

      {!activeCart || activeCart.sellerGroups.length === 0 ? (
        <EmptyState
          title="Your shopping cart is empty"
          description="Explore verified sellers and add items to begin multi-vendor checkout."
          action={
            <Link
              href="/products"
              className="inline-flex min-h-[40px] items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >
              Browse Marketplace
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            {activeCart.sellerGroups.map((group) => (
              <SellerCartGroupCard
                key={group.shopId ?? "direct"}
                group={group}
                onUpdateQuantity={(pid, qty) => void runAction(() => updateQuantity(pid, qty))}
                onSaveForLater={(pid) => void runAction(() => toggleSaveForLater(pid, true))}
                onRemove={(pid) => void runAction(() => removeItem(pid))}
              />
            ))}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-surface p-5 space-y-3">
              <h2 className="text-sm font-semibold">Promotional Coupon</h2>
              <CouponPreview
                appliedCoupon={activeCart.appliedCoupon}
                onApply={handleApplyCoupon}
                error={couponError}
              />
            </div>
            <CartSummaryCard cart={activeCart} />
          </div>
        </div>
      )}

      {activeCart ? (
        <SavedForLaterSection
          items={activeCart.savedForLater}
          onMoveToCart={(pid) =>
            void runAction(async () => {
              await toggleSaveForLater(pid, false);
              await refreshCart();
            })
          }
          onRemove={(pid) => void runAction(() => removeItem(pid))}
        />
      ) : null}
    </main>
  );
}
