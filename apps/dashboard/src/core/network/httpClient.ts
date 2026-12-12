import { getForemanSession } from "@/core/auth/sessionStore";

export interface HttpRequestOptions {
  readonly method?: "GET" | "POST" | "PATCH" | "DELETE";
  readonly headers?: Record<string, string>;
  readonly body?: unknown;
  readonly timeoutMs?: number;
}

function extractErrorDetail(payload: unknown, fallback: string): string {
  if (typeof payload === "object" && payload !== null && "detail" in payload) {
    const detail = (payload as { detail: unknown }).detail;
    if (typeof detail === "string" && detail.length > 0) {
      return detail;
    }
  }
  return fallback;
}

export async function requestJsonWithTimeout<T>(
  url: string,
  options: HttpRequestOptions = {},
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 4000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const session = getForemanSession();
  const provided = options.headers ?? {};
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Tenant-ID": session.tenantId,
    "X-User-Role": session.role,
    "X-User-Email": session.email,
    ...provided,
  };

  if (session.accessToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${session.accessToken}`;
  }

  let serializedBody: string | undefined;
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    serializedBody = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: serializedBody,
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      let message = `HTTP ${response.status} from ${url}`;
      try {
        const errorJson: unknown = await response.json();
        message = extractErrorDetail(errorJson, message);
      } catch {
        // Ignore non-JSON error body
      }
      throw new Error(message);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 3000,
): Promise<T> {
  return requestJsonWithTimeout<T>(url, { method: "GET", timeoutMs });
}
