import type { ApiErrorDTO, BootstrapDTO, MediaUsageDTO } from "@shared/schemas";

/**
 * Small typed fetch wrapper for the Worker API.
 *
 * Note: the Worker's Hono app exports `AppType` for RPC (`hc<AppType>`), but
 * importing it into the client type graph would pull Workers-only globals
 * (D1Database, Fetcher) into the browser build. The client therefore uses
 * the shared DTO types and Zod schemas directly (see ADR 0005).
 */
export class ApiRequestError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string[]>;
  references?: MediaUsageDTO[];

  constructor(status: number, body: ApiErrorDTO | null, fallbackMessage: string) {
    super(body?.message ?? body?.error ?? fallbackMessage);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = body?.error ?? "request_failed";
    this.fields = body?.fields;
    this.references = body?.references;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (init.body && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers,
      credentials: "same-origin",
    });
  } catch {
    throw new ApiRequestError(0, { error: "network_error", message: "Could not reach the server." }, "Network error");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const body: unknown = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    throw new ApiRequestError(
      response.status,
      isJson ? (body as ApiErrorDTO) : null,
      `Request failed (${response.status})`
    );
  }

  return body as T;
}

/**
 * Fetch the single public bootstrap payload.
 * `no-cache` makes the browser revalidate with the ETag on every load, so the
 * `stale-while-revalidate` window (meant for shared caches) cannot show old
 * content after an admin edit. Unchanged data still costs one cheap 304.
 */
export function fetchBootstrap(): Promise<BootstrapDTO> {
  return apiFetch<BootstrapDTO>("/api/public/bootstrap", { cache: "no-cache" });
}
