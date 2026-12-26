import { API_ENDPOINTS, apiClient, setApiAccessToken } from "@/lib/api/config";
import type { User } from "@/types";

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  role?: "customer" | "seller";
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken?: string;
}

export async function registerAccount(payload: RegisterPayload): Promise<AuthResponse> {
  const res = await apiClient.post<AuthResponse>(API_ENDPOINTS.auth.register, payload);
  if (res.accessToken) {
    setApiAccessToken(res.accessToken);
  }
  return res;
}

export async function updateMyProfile(payload: {
  firstName: string;
  lastName: string;
  phoneNumber: string;
}): Promise<User> {
  return apiClient.patch<User>(API_ENDPOINTS.auth.me, payload);
}

export async function requestVerificationToken(): Promise<{ uid: string; token: string; isVerified: boolean }> {
  return apiClient.post("/auth/verify/", {});
}

export async function confirmVerificationToken(token: string): Promise<{ isVerified: boolean; user: User }> {
  return apiClient.post("/auth/verify/", { token });
}

export async function requestPasswordRecovery(email: string): Promise<{ detail: string }> {
  return apiClient.post("/auth/password-recovery/", { email });
}

export async function confirmPasswordRecovery(payload: {
  uid: string;
  token: string;
  newPassword: string;
}): Promise<{ detail: string }> {
  return apiClient.post("/auth/password-recovery/", payload);
}
