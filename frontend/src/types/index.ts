export type UserRole = "customer" | "seller" | "admin";

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role: UserRole;
  isVerified: boolean;
  avatarUrl?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface ShopSummary {
  id: string;
  name: string;
  slug: string;
  isVerified: boolean;
  locationCity?: string;
}

export interface ProductImage {
  url: string;
  altText: string;
  isPrimary: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  currency: "ETB" | "USD";
  stock: number;
  isAvailable: boolean;
  brand?: string;
  attributes?: Record<string, string>;
  variations?: Array<{
    sku: string;
    label: string;
    price: number;
    stock: number;
  }>;
  category: Category;
  shop?: ShopSummary;
  images: ProductImage[];
  averageRating: number;
  reviewCount: number;
}

export interface ProductReview {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  isEdited: boolean;
  createdAt: string;
}

export interface ProductDetail extends Product {
  reviews: ProductReview[];
  relatedProducts: Product[];
}

export interface ShopDetail extends ShopSummary {
  description: string;
  products: Product[];
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
  totalAmount: number;
  currency: string;
  createdAt: string;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  status: number;
  fieldErrors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
