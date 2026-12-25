/**
 * HTTP transport for the frontend API layer.
 * - Wraps fetch with timeout + JSON handling.
 * - Normalizes failures to the error codes documented in 05-api-contracts.md §10.
 */

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: string, status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

const ERROR_CODE_BY_STATUS: Record<number, string> = {
  400: "validation_error",
  401: "unauthorized",
  403: "unauthorized",
  404: "not_found",
  409: "conflict",
  429: "rate_limited",
  500: "internal_error",
};

async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function http<T>(
  path: string,
  options: { method?: string; body?: unknown; timeoutMs?: number } = {},
): Promise<T> {
  const { method = "GET", body, timeoutMs = 15000 } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(path, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const payload = await parseBody(res);

    if (!res.ok) {
      const code =
        (payload && typeof payload === "object" && "error" in payload
          ? (payload as { error?: { code?: string } }).error?.code
          : undefined) ?? ERROR_CODE_BY_STATUS[res.status] ?? "internal_error";

      const message =
        payload && typeof payload === "object" && "error" in payload
          ? (payload as { error?: { message?: string } }).error?.message ?? res.statusText
          : res.statusText;

      throw new ApiError(code, res.status, message, payload);
    }

    // Mutations invalidate any cached data — notify subscribers to refetch.
    if (method !== "GET" && typeof window !== "undefined") {
      window.dispatchEvent(new Event("jk:data-changed"));
    }

    return payload as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("internal_error", 0, "Request timed out. Please try again.");
    }
    if (err instanceof TypeError) {
      // network failure / offline
      throw new ApiError("internal_error", 0, "Network error — check your connection.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const httpGet = <T>(path: string) => http<T>(path);
export const httpPost = <T>(path: string, body?: unknown) => http<T>(path, { method: "POST", body });
export const httpPatch = <T>(path: string, body?: unknown) => http<T>(path, { method: "PATCH", body });
export const httpPut = <T>(path: string, body?: unknown) => http<T>(path, { method: "PUT", body });
export const httpDelete = <T>(path: string) => http<T>(path, { method: "DELETE" });
