import type { ApiErrorPayload } from "@/types";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "ApiError";
    this.code = payload.code;
    this.status = payload.status;
    this.fieldErrors = payload.fieldErrors;
  }
}

export function normalizeApiError(status: number, payload: unknown): ApiError {
  if (typeof payload === "object" && payload !== null) {
    const record = payload as Record<string, unknown>;
    const message =
      typeof record.message === "string"
        ? record.message
        : typeof record.detail === "string"
          ? record.detail
          : `Request failed (${status})`;
    const code = typeof record.code === "string" ? record.code : `HTTP_${status}`;
    const fieldErrors =
      typeof record.fieldErrors === "object" && record.fieldErrors !== null
        ? (record.fieldErrors as Record<string, string[]>)
        : undefined;
    return new ApiError({ code, message, status, fieldErrors });
  }

  return new ApiError({
    code: `HTTP_${status}`,
    message: status >= 500 ? "Server error. Please try again later." : `Request failed (${status})`,
    status,
  });
}

export function getUserFriendlyErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Please sign in to continue.";
    if (error.status === 403) return "You do not have permission to perform this action.";
    if (error.status === 404) return "The requested resource was not found.";
    return error.message;
  }
  if (error instanceof Error && error.name === "AbortError") {
    return "The request timed out. Please check your connection and try again.";
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "An unexpected error occurred.";
}
