"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  adminCreateCategory,
  adminModerateProduct,
  adminVerifySeller,
  fetchAdminDashboard,
  type AdminDashboardPayload,
} from "@/lib/api/dashboards";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { ProtectedRoute } from "@/lib/auth/protected-route";
import { LogoutButton } from "@/components/auth/logout-button";
import { DashboardTable } from "@/components/dashboard/dashboard-table";
import { AdminPaymentOversight } from "@/components/dashboard/admin/payment-oversight";
import { AdminAiAnalyticsPanel } from "@/components/dashboard/admin/ai-admin-analytics";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardPayload | null>(null);
  const [catName, setCatName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    fetchAdminDashboard()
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

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    await adminCreateCategory({ name: catName.trim() });
    setCatName("");
    reload();
  };

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <main className="marketplace-container py-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Administrator Console</h1>
            <p className="text-sm text-muted-foreground">
              Platform-wide user management, seller verification, moderation, and reporting.
            </p>
          </div>
          <LogoutButton />
        </div>

        {loading ? (
          <Skeleton className="h-64 w-full rounded-xl" />
        ) : error || !data ? (
          <ErrorState message={error ?? "Unable to load admin console."} onRetry={reload} />
        ) : (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Total Users</p>
                <p className="mt-1 text-2xl font-bold">{data.metrics.totalUsers}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Sellers</p>
                <p className="mt-1 text-2xl font-bold">{data.metrics.totalSellers}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Active Shops</p>
                <p className="mt-1 text-2xl font-bold">{data.metrics.totalShops}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Total Orders</p>
                <p className="mt-1 text-2xl font-bold">{data.metrics.totalOrders}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Completed Revenue</p>
                <p className="mt-1 text-xl font-bold text-primary">
                  {formatMoney(data.metrics.totalRevenue, "ETB")}
                </p>
              </div>
            </div>

            <section aria-labelledby="admin-users-heading" className="space-y-3">
              <h2 id="admin-users-heading" className="text-lg font-semibold">
                Users &amp; Seller Approval
              </h2>
              <DashboardTable
                caption="Platform users and seller verification"
                rows={data.users}
                rowKey={(u) => u.id}
                columns={[
                  { key: "username", header: "Username", render: (u) => u.username },
                  { key: "email", header: "Email", render: (u) => u.email },
                  { key: "role", header: "Role", render: (u) => <Badge>{u.role}</Badge> },
                  {
                    key: "verified",
                    header: "Status",
                    render: (u) => (
                      <Badge variant={u.isVerified ? "success" : "accent"}>
                        {u.isVerified ? "Verified" : "Unverified"}
                      </Badge>
                    ),
                  },
                  {
                    key: "action",
                    header: "Action",
                    align: "right",
                    render: (u) =>
                      u.role === "seller" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            void adminVerifySeller(u.id, !u.isVerified).then(reload)
                          }
                        >
                          {u.isVerified ? "Revoke" : "Approve Seller"}
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      ),
                  },
                ]}
              />
            </section>

            <section aria-labelledby="admin-products-heading" className="space-y-3">
              <h2 id="admin-products-heading" className="text-lg font-semibold">
                Product Moderation
              </h2>
              <DashboardTable
                caption="Product moderation queue"
                rows={data.products}
                rowKey={(p) => p.id}
                columns={[
                  { key: "name", header: "Product", render: (p) => p.name },
                  { key: "shop", header: "Seller", render: (p) => p.shop?.name ?? "—" },
                  {
                    key: "status",
                    header: "Visibility",
                    render: (p) => (
                      <Badge variant={p.isAvailable ? "success" : "danger"}>
                        {p.isAvailable ? "Visible" : "Hidden"}
                      </Badge>
                    ),
                  },
                  {
                    key: "moderate",
                    header: "Moderation",
                    align: "right",
                    render: (p) => (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          void adminModerateProduct(p.slug, !p.isAvailable).then(reload)
                        }
                      >
                        {p.isAvailable ? "Hide" : "Approve"}
                      </Button>
                    ),
                  },
                ]}
              />
            </section>

            <section aria-labelledby="admin-categories-heading" className="space-y-3">
              <h2 id="admin-categories-heading" className="text-lg font-semibold">
                Category Management ({data.categories.length})
              </h2>
              <form onSubmit={(e) => void handleAddCategory(e)} className="flex gap-2 max-w-md">
                <Input
                  aria-label="New category name"
                  placeholder="New category name..."
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                />
                <Button type="submit">Add Category</Button>
              </form>
            </section>

            <section aria-labelledby="admin-orders-heading" className="space-y-3">
              <h2 id="admin-orders-heading" className="text-lg font-semibold">
                Order &amp; Payment Oversight
              </h2>
              <DashboardTable
                caption="Platform order oversight"
                rows={data.orders}
                rowKey={(o) => o.id}
                columns={[
                  { key: "orderNumber", header: "Order #", render: (o) => o.orderNumber },
                  { key: "status", header: "Status", render: (o) => <Badge>{o.status}</Badge> },
                  {
                    key: "total",
                    header: "Total",
                    align: "right",
                    render: (o) => formatMoney(o.totalAmount, o.currency),
                  },
                  { key: "date", header: "Date", render: (o) => o.createdAt.slice(0, 10) },
                ]}
              />
            </section>

            <AdminPaymentOversight />
            <AdminAiAnalyticsPanel />
          </div>
        )}
      </main>
    </ProtectedRoute>
  );
}
