"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { fetchCart, submitCheckoutApi } from "@/lib/api/cart";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import type { CartPayload } from "@/types";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { useCart } from "@/lib/cart/cart-context";
import {
  CheckoutAddressSelector,
  type ShippingAddressState,
} from "@/components/checkout/address-selector";
import {
  DeliveryMethodSelector,
  type DeliveryMethod,
} from "@/components/checkout/delivery-method-selector";
import { CheckoutOrderSummary } from "@/components/checkout/checkout-summary";
import { NotificationBanner } from "@/components/feedback/notification-banner";
import { EmptyState } from "@/components/feedback/empty-state";
import { Skeleton } from "@/components/feedback/skeleton";
import Link from "next/link";

export default function CheckoutPage() {
  const router = useRouter();
  const { refreshCart } = useCart();
  const idempotencyKeyRef = useRef<string>("");

  useEffect(() => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? `chk-${crypto.randomUUID()}`
          : "chk-client-session";
    }
  }, []);

  const [address, setAddress] = useState<ShippingAddressState>({
    shippingAddress: "",
    shippingCity: "Jimma",
    shippingPhone: "",
  });
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("standard");
  const [cart, setCart] = useState<CartPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCart(deliveryMethod)
      .then((res) => {
        if (active) setCart(res);
      })
      .catch((err) => {
        if (active) setError(getUserFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [deliveryMethod]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const order = await submitCheckoutApi({
        ...address,
        deliveryMethod,
        couponCode: cart?.appliedCoupon ?? undefined,
        idempotencyKey: idempotencyKeyRef.current,
      });
      await refreshCart();
      router.push(`/orders/${encodeURIComponent(order.orderNumber)}`);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProtectedRoute>
      <main className="marketplace-container py-8 space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Multi-Vendor Checkout</h1>

        {error ? <NotificationBanner variant="error" title="Checkout error" message={error} /> : null}

        {loading ? (
          <Skeleton className="h-64 w-full rounded-xl" />
        ) : !cart || cart.sellerGroups.length === 0 ? (
          <EmptyState
            title="Your cart is empty"
            description="Add products before proceeding to checkout."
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
          <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="space-y-6">
              <CheckoutAddressSelector value={address} onChange={setAddress} />
              <DeliveryMethodSelector value={deliveryMethod} onChange={setDeliveryMethod} />
            </div>
            <CheckoutOrderSummary cart={cart} submitting={submitting} />
          </form>
        )}
      </main>
    </ProtectedRoute>
  );
}
