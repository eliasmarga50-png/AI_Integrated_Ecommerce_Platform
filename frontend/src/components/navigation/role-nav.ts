import type { UserRole } from "@/types";

export interface NavLinkItem {
  label: string;
  href: string;
  roles?: UserRole[];
}

export const ROLE_NAVIGATION_ITEMS: NavLinkItem[] = [
  { label: "Marketplace", href: "/" },
  { label: "Products", href: "/products" },
  { label: "Shops", href: "/shops" },
  { label: "My Orders", href: "/dashboard/customer", roles: ["customer"] },
  { label: "Seller Center", href: "/dashboard/seller", roles: ["seller"] },
  { label: "Admin Console", href: "/dashboard/admin", roles: ["admin"] },
];

export function getNavigationForRole(role: UserRole | null): NavLinkItem[] {
  return ROLE_NAVIGATION_ITEMS.filter(
    (item) => !item.roles || (role !== null && item.roles.includes(role))
  );
}
