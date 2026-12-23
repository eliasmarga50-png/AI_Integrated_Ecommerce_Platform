export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  timeoutMs?: number;
}

export class TypedApiClient {
  private readonly baseUrl: string;
  private getAuthToken?: () => string | null;

  constructor(baseUrl: string, getAuthToken?: () => string | null) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.getAuthToken = getAuthToken;
  }

  private buildUrl(path: string, params?: RequestOptions["params"]): string {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${normalizedPath}`, "http://localhost");
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    if (this.baseUrl.startsWith("http")) {
      return url.toString();
    }
    return `${url.pathname}${url.search}`;
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { body, params, timeoutMs = 15000, headers, ...init } = options;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const requestHeaders = new Headers(headers);
    if (!requestHeaders.has("Content-Type") && body !== undefined && !(body instanceof FormData)) {
      requestHeaders.set("Content-Type", "application/json");
    }
    const token = this.getAuthToken?.();
    if (token && !requestHeaders.has("Authorization")) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
    }

    try {
      const response = await fetch(this.buildUrl(path, params), {
        ...init,
        headers: requestHeaders,
        credentials: "include",
        signal: controller.signal,
        body:
          body === undefined
            ? undefined
            : body instanceof FormData
              ? body
              : JSON.stringify(body),
      });

      const contentType = response.headers.get("content-type") ?? "";
      const isJson = contentType.includes("application/json");
      const payload = isJson ? ((await response.json()) as unknown) : await response.text();

      if (!response.ok) {
        throw new Error(
          typeof payload === "object" && payload !== null && "message" in payload
            ? String((payload as { message: unknown }).message)
            : `Request failed with status ${response.status}`
        );
      }

      return payload as T;
    } finally {
      clearTimeout(timer);
    }
  }

  get<T>(path: string, options?: Omit<RequestOptions, "method" | "body">): Promise<T> {
    return this.request<T>(path, { ...options, method: "GET" });
  }

  post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">): Promise<T> {
    return this.request<T>(path, { ...options, method: "POST", body });
  }

  patch<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">): Promise<T> {
    return this.request<T>(path, { ...options, method: "PATCH", body });
  }

  delete<T>(path: string, options?: Omit<RequestOptions, "method" | "body">): Promise<T> {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }
}
