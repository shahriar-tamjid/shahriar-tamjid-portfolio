import { Hono } from "hono";
import type { AppEnv } from "../env";
import { base64ToBytes } from "../services/media";
import { safeWaitUntil } from "../services/cache";

export const mediaRoutes = new Hono<AppEnv>();

/**
 * Serve image bytes from D1 by key.
 * - Cache API first (D1 is read at most once per edge location per image)
 * - Content-addressed URLs are immutable
 * - If-None-Match returns 304 without touching the blob
 * - Uploaded SVGs are sandboxed so they cannot run script
 */
mediaRoutes.get("/:key", async (c) => {
  const key = c.req.param("key");
  if (!/^[a-f0-9]{16}-[a-z0-9-]+\.[a-z0-9]+$/.test(key)) {
    return c.json({ error: "not_found", message: "Image not found." }, 404);
  }

  const etag = `"${key.slice(0, 16)}"`;
  const ifNoneMatch = c.req.header("if-none-match");
  if (ifNoneMatch) {
    const tags = ifNoneMatch.split(",").map((tag) => tag.trim());
    if (tags.includes(etag) || tags.includes("*")) {
      return new Response(null, {
        status: 304,
        headers: { ETag: etag, "Cache-Control": "public, max-age=31536000, immutable" },
      });
    }
  }

  const cache = caches.default;
  const cacheKey = new Request(new URL(c.req.url).toString(), { method: "GET" });
  const cached = await cache.match(cacheKey);
  if (cached) {
    // Copy so middleware can add headers (cached headers are immutable).
    return new Response(cached.body, { status: 200, headers: new Headers(cached.headers) });
  }

  const row = await c.env.DB.prepare(
    "SELECT m.mime, b.data FROM media m JOIN media_blobs b ON b.media_id = m.id WHERE m.key = ?"
  )
    .bind(key)
    .first<{ mime: string; data: string }>();
  if (!row) {
    return c.json({ error: "not_found", message: "Image not found." }, 404);
  }

  const bytes = base64ToBytes(row.data);
  const headers = new Headers({
    "Content-Type": row.mime,
    "Cache-Control": "public, max-age=31536000, immutable",
    ETag: etag,
    "X-Content-Type-Options": "nosniff",
  });
  if (row.mime === "image/svg+xml") {
    headers.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  }

  const response = new Response(bytes as unknown as BodyInit, { status: 200, headers });
  safeWaitUntil(c, cache.put(cacheKey, response.clone()));
  return response;
});
