import { apiClient } from "@/lib/api/config";
import type { CartPayload, FullOrderPayload } from "@/types";

export async function fetchCart(
  deliveryMethod: "standard" | "express" | "pickup" = "standard",
  coupon: string = ""
): Promise<CartPayload> {
  return apiClient.get<CartPayload>("/cart/", {
    params: { delivery_method: deliveryMethod, coupon: coupon || undefined },
  });
}

export async function addToCartApi(
  productId: string,
  quantity: number = 1,
  variantSku: string = ""
): Promise<CartPayload> {
  return apiClient.post<CartPayload>("/cart/add/", { productId, quantity, variantSku });
}

export async function updateCartItemApi(
  productId: string,
  updates: { quantity?: number; savedForLater?: boolean }
): Promise<CartPayload> {
  return apiClient.patch<CartPayload>("/cart/update/", { productId, ...updates });
}

export async function removeCartItemApi(productId: string): Promise<CartPayload> {
  return apiClient.post<CartPayload>("/cart/remove/", { productId });
}

export async function clearCartApi(): Promise<CartPayload> {
  return apiClient.post<CartPayload>("/cart/clear/", {});
}

export async function syncGuestCartApi(
  items: Array<{ productId: string; quantity: number; variantSku?: string }>
): Promise<CartPayload> {
  return apiClient.post<CartPayload>("/cart/sync/", { items });
}

export async function previewCouponApi(
  couponCode: string,
  deliveryMethod: "standard" | "express" | "pickup"
): Promise<CartPayload> {
  return apiClient.post<CartPayload>("/cart/coupon-preview/", { couponCode, deliveryMethod });
}

export interface CheckoutPayload {
  shippingAddress: string;
  shippingCity: string;
  shippingPhone: string;
  deliveryMethod: "standard" | "express" | "pickup";
  couponCode?: string;
  idempotencyKey: string;
}

export async function submitCheckoutApi(payload: CheckoutPayload): Promise<FullOrderPayload> {
  return apiClient.post<FullOrderPayload>("/orders/checkout/", payload, {
    headers: { "Idempotency-Key": payload.idempotencyKey },
  });
}

export async function fetchOrderTrackingApi(orderNumber: string): Promise<FullOrderPayload> {
  return apiClient.get<FullOrderPayload>(`/orders/${encodeURIComponent(orderNumber)}/`);
}

export async function cancelOrderApi(orderNumber: string): Promise<FullOrderPayload> {
  return apiClient.post<FullOrderPayload>(`/orders/${encodeURIComponent(orderNumber)}/cancel/`, {});
}

export async function submitOrderRequestApi(
  orderNumber: string,
  requestType: "return" | "refund",
  reason: string
): Promise<FullOrderPayload> {
  return apiClient.post<FullOrderPayload>(`/orders/${encodeURIComponent(orderNumber)}/request/`, {
    requestType,
    reason,
  });
}

export async function updateSellerFulfillmentApi(
  orderNumber: string,
  status: "accepted" | "processing" | "dispatched" | "delivered",
  trackingCode: string = ""
): Promise<FullOrderPayload> {
  return apiClient.post<FullOrderPayload>(
    `/orders/${encodeURIComponent(orderNumber)}/fulfillment/`,
    { status, trackingCode }
  );
}

export async function fetchOrderReceiptApi(orderNumber: string): Promise<FullOrderPayload> {
  return apiClient.get<FullOrderPayload>(`/orders/${encodeURIComponent(orderNumber)}/receipt/`);
}
