/** Cache API helpers for the public bootstrap response. */

export function bootstrapCacheKey(requestUrl: string): Request {
  return new Request(new URL("/api/public/bootstrap", requestUrl).toString(), { method: "GET" });
}

/**
 * Remove the cached bootstrap response so edits appear immediately.
 * If deletion fails the response still expires after `s-maxage=60` seconds.
 */
export async function purgeBootstrapCache(requestUrl: string): Promise<void> {
  try {
    await caches.default.delete(bootstrapCacheKey(requestUrl));
  } catch (error) {
    console.warn("[cache] bootstrap purge failed:", error);
  }
}

/** Small helper: hex-encode an ArrayBuffer. */
export function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Schedule background work with `waitUntil` when an ExecutionContext exists
 * (it does not when the app is called directly in tests).
 */
export function safeWaitUntil(
  ctx: { executionCtx?: { waitUntil(promise: Promise<unknown>): void } },
  promise: Promise<unknown>
): void {
  try {
    const executionCtx = ctx.executionCtx;
    if (executionCtx) executionCtx.waitUntil(promise);
  } catch {
    // No ExecutionContext (direct app.request in tests); the work still runs.
  }
}

/** SHA-256 hex digest of a UTF-8 string. */
export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return toHex(digest);
}
