"use client";

import { useEffect, useState } from "react";
import { fetchCustomerDashboard, type CustomerOrder } from "@/lib/api/dashboards";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { CustomerOrderHistory } from "@/components/dashboard/customer/order-history";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";

export default function OrdersPage() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCustomerDashboard()
      .then((res) => {
        if (active) setOrders(res.orders);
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
    <ProtectedRoute>
      <main className="marketplace-container py-8 space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">My Orders</h1>
        {loading ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : error ? (
          <ErrorState message={error} />
        ) : (
          <CustomerOrderHistory orders={orders} />
        )}
      </main>
    </ProtectedRoute>
  );
}
