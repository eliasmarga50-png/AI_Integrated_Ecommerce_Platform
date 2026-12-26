import { apiClient } from "@/lib/api/config";
import type {
  DeliveryAssignmentResult,
  DeliveryQuote,
  PaymentGatewayCode,
  PaymentView,
  SellerPayoutEntry,
} from "@/types";

export async function fetchPaymentHistoryApi(): Promise<PaymentView[]> {
  const res = await apiClient.get<{ items: PaymentView[] }>("/payments/");
  return res.items;
}

export async function initiatePaymentApi(payload: {
  orderNumber: string;
  gateway: PaymentGatewayCode;
  idempotencyKey: string;
}): Promise<{ payment: PaymentView; gatewayResponse: Record<string, unknown> }> {
  return apiClient.post("/payments/", payload, {
    headers: { "Idempotency-Key": payload.idempotencyKey },
  });
}

export async function verifyPaymentApi(
  transactionReference: string
): Promise<{ payment: PaymentView; verified?: boolean }> {
  return apiClient.post(
    `/payments/${encodeURIComponent(transactionReference)}/verify/`,
    {}
  );
}

export async function fetchAdminPaymentOversightApi(): Promise<{
  payments: PaymentView[];
  payouts: SellerPayoutEntry[];
}> {
  return apiClient.get("/payments/admin/oversight/");
}

export async function adminRefundPaymentApi(
  transactionReference: string,
  reason: string
): Promise<{ payment: PaymentView }> {
  return apiClient.post(
    `/payments/admin/${encodeURIComponent(transactionReference)}/refund/`,
    { reason }
  );
}

export async function fetchSellerPayoutsApi(): Promise<SellerPayoutEntry[]> {
  const res = await apiClient.get<{ items: SellerPayoutEntry[] }>("/payments/seller/payouts/");
  return res.items;
}

export async function fetchDeliveryQuoteApi(
  city: string,
  method: "standard" | "express" | "pickup"
): Promise<DeliveryQuote> {
  return apiClient.get<DeliveryQuote>("/delivery/quote/", { params: { city, method } });
}

export async function assignSellerDeliveryApi(
  orderNumber: string,
  payload: {
    courierName: string;
    courierPhone: string;
    status: "assigned" | "in_transit" | "delivered";
  }
): Promise<DeliveryAssignmentResult> {
  return apiClient.post<DeliveryAssignmentResult>(
    `/delivery/${encodeURIComponent(orderNumber)}/assign/`,
    payload
  );
}
