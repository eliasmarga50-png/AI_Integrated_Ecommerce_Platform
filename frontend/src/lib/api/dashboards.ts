import { apiClient } from "@/lib/api/config";
import type { Category, Product, ShopSummary, User } from "@/types";

export interface CustomerOrderItem {
  id: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  currency: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPhone: string;
  createdAt: string;
  items: CustomerOrderItem[];
}

export interface CustomerReviewItem {
  id: string;
  productName: string;
  productSlug: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
}

export interface CustomerDashboardPayload {
  profile: User;
  orders: CustomerOrder[];
  reviews: CustomerReviewItem[];
}

export async function fetchCustomerDashboard(): Promise<CustomerDashboardPayload> {
  return apiClient.get<CustomerDashboardPayload>("/dashboard/customer/");
}

export async function fetchCustomerOrderDetail(orderNumber: string): Promise<CustomerOrder> {
  return apiClient.get<CustomerOrder>(
    `/dashboard/customer/orders/${encodeURIComponent(orderNumber)}/`
  );
}

export interface SellerDashboardPayload {
  shop: (ShopSummary & { description: string; isActive: boolean }) | null;
  products: Product[];
  stats: {
    totalProducts: number;
    lowStockCount: number;
    totalOrders: number;
    totalRevenue: number;
  };
  orders: CustomerOrder[];
  reviews: CustomerReviewItem[];
}

export async function fetchSellerDashboard(): Promise<SellerDashboardPayload> {
  return apiClient.get<SellerDashboardPayload>("/dashboard/seller/");
}

export async function saveSellerShop(payload: {
  name: string;
  description: string;
  isActive?: boolean;
}): Promise<ShopSummary> {
  return apiClient.post<ShopSummary>("/dashboard/seller/shop/", payload);
}

export async function createSellerProduct(payload: {
  name: string;
  categoryId: string;
  price: string;
  stock: number;
  description: string;
}): Promise<Product> {
  return apiClient.post<Product>("/dashboard/seller/products/", payload);
}

export async function updateSellerProduct(
  slug: string,
  payload: Partial<{ name: string; price: string; stock: number; isAvailable: boolean; description: string }>
): Promise<Product> {
  return apiClient.patch<Product>(
    `/dashboard/seller/products/${encodeURIComponent(slug)}/`,
    payload
  );
}

export interface AdminDashboardPayload {
  metrics: {
    totalUsers: number;
    totalSellers: number;
    totalShops: number;
    totalProducts: number;
    totalOrders: number;
    totalRevenue: number;
  };
  users: User[];
  shops: Array<ShopSummary & { ownerUsername: string; isActive: boolean }>;
  products: Product[];
  categories: Category[];
  orders: CustomerOrder[];
}

export async function fetchAdminDashboard(): Promise<AdminDashboardPayload> {
  return apiClient.get<AdminDashboardPayload>("/dashboard/admin/");
}

export async function adminVerifySeller(userId: string, isVerified: boolean): Promise<User> {
  return apiClient.patch<User>(`/dashboard/admin/sellers/${encodeURIComponent(userId)}/verify/`, {
    isVerified,
  });
}

export async function adminModerateProduct(slug: string, isAvailable: boolean): Promise<Product> {
  return apiClient.patch<Product>(
    `/dashboard/admin/products/${encodeURIComponent(slug)}/moderate/`,
    { isAvailable }
  );
}

export async function adminCreateCategory(payload: {
  name: string;
  description?: string;
}): Promise<Category> {
  return apiClient.post<Category>("/dashboard/admin/categories/", payload);
}
