"use client";

import Link from "next/link";
import { User as UserIcon } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Dropdown } from "@/components/ui/dropdown";
import { useRouter } from "next/navigation";

export function AccountNavigation() {
  const { user, isAuthenticated, logout } = useAuth();
  const router = useRouter();

  if (!isAuthenticated || !user) {
    return (
      <Link
        href="/login"
        aria-label="Sign in or register"
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted"
      >
        <UserIcon className="h-4 w-4 text-primary" aria-hidden="true" />
        <span className="hidden sm:inline">Sign in</span>
      </Link>
    );
  }

  const dashboardHref =
    user.role === "admin"
      ? "/dashboard/admin"
      : user.role === "seller"
        ? "/dashboard/seller"
        : "/dashboard/customer";

  return (
    <Dropdown
      label={user.firstName || user.username}
      triggerIcon={<UserIcon className="h-4 w-4 text-primary" aria-hidden="true" />}
      items={[
        { id: "dashboard", label: "Dashboard", onSelect: () => router.push(dashboardHref) },
        { id: "profile", label: "Profile", onSelect: () => router.push("/profile") },
        {
          id: "logout",
          label: "Sign out",
          onSelect: () => {
            void logout();
          },
        },
      ]}
    />
  );
}
