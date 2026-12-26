"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchCustomerDashboard, type CustomerDashboardPayload } from "@/lib/api/dashboards";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { LogoutButton } from "@/components/auth/logout-button";
import { CustomerOrderHistory } from "@/components/dashboard/customer/order-history";
import { CustomerAddressManager } from "@/components/dashboard/customer/address-manager";
import { CommunicationPreferences } from "@/components/dashboard/customer/communication-preferences";
import { CustomerReviewManager } from "@/components/dashboard/customer/review-manager";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";

export default function CustomerDashboardPage() {
  const [data, setData] = useState<CustomerDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCustomerDashboard()
      .then((res) => {
        if (active) setData(res);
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
  }, []);

  return (
    <ProtectedRoute allowedRoles={["customer", "seller", "admin"]}>
      <main className="marketplace-container py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Customer Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              Manage your orders, delivery addresses, wishlist, and reviews.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/wishlist" className="text-xs font-semibold text-primary hover:underline">
              Wishlist
            </Link>
            <Link href="/recently-viewed" className="text-xs font-semibold text-primary hover:underline">
              Recently Viewed
            </Link>
            <Link href="/profile" className="text-xs font-semibold text-primary hover:underline">
              Edit Profile
            </Link>
            <LogoutButton />
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-64 w-full rounded-xl" />
        ) : error || !data ? (
          <ErrorState message={error ?? "Unable to load customer dashboard."} />
        ) : (
          <div className="space-y-6">
            <CustomerOrderHistory orders={data.orders} />
            <div className="grid gap-6 lg:grid-cols-2">
              <CustomerAddressManager />
              <CommunicationPreferences />
            </div>
            <CustomerReviewManager reviews={data.reviews} />
          </div>
        )}
      </main>
    </ProtectedRoute>
  );
}
