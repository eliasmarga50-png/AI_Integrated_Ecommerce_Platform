"use client";

import { useCallback, useEffect, useState } from "react";
import type { Category } from "@/types";
import { fetchCategories } from "@/lib/api/catalog";
import { fetchSellerDashboard, type SellerDashboardPayload } from "@/lib/api/dashboards";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { LogoutButton } from "@/components/auth/logout-button";
import { SellerOnboardingCard } from "@/components/dashboard/seller/seller-onboarding";
import { SellerProfileAndSettings } from "@/components/dashboard/seller/seller-settings";
import { SellerVerificationForm } from "@/components/dashboard/seller/seller-verification";
import { SellerProductManager } from "@/components/dashboard/seller/seller-product-manager";
import { SellerAnalyticsAndOrders } from "@/components/dashboard/seller/seller-analytics-and-orders";
import { SellerPayoutLedgerView } from "@/components/dashboard/seller/payout-ledger";
import { SellerDeliveryManager } from "@/components/dashboard/seller/delivery-manager";
import { SellerAiCopilot } from "@/components/dashboard/seller/ai-seller-copilot";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";

export default function SellerDashboardPage() {
  const [data, setData] = useState<SellerDashboardPayload | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  useEffect(() => {
    void fetchCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;
    fetchSellerDashboard()
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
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
  }, [reloadTick]);

  return (
    <ProtectedRoute allowedRoles={["seller", "admin"]}>
      <main className="marketplace-container py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Seller Center</h1>
            <p className="text-sm text-muted-foreground">
              Manage your storefront, product catalog, inventory, orders, and sales analytics.
            </p>
          </div>
          <LogoutButton />
        </div>

        {loading ? (
          <Skeleton className="h-64 w-full rounded-xl" />
        ) : error || !data ? (
          <ErrorState message={error ?? "Unable to load seller center."} onRetry={reload} />
        ) : !data.shop ? (
          <SellerOnboardingCard onCreated={reload} />
        ) : (
          <div className="space-y-6">
            <SellerAiCopilot />
            <SellerAnalyticsAndOrders data={data} />
            <SellerDeliveryManager
              orderNumbers={data.orders.map((o) => o.orderNumber)}
              onAssigned={reload}
            />
            <SellerPayoutLedgerView />
            <SellerProductManager
              products={data.products}
              categories={categories}
              onChanged={reload}
            />
            <div className="grid gap-6 lg:grid-cols-2">
              <SellerProfileAndSettings shop={data.shop} onSaved={reload} />
              <SellerVerificationForm isVerified={data.shop.isVerified} />
            </div>
          </div>
        )}
      </main>
    </ProtectedRoute>
  );
}
