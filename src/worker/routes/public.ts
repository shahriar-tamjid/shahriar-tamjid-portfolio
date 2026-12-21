import { Hono } from "hono";
import type { AppEnv } from "../env";
import { getBootstrap } from "../services/content";
import { bootstrapCacheKey, sha256Hex } from "../services/cache";

export const publicRoutes = new Hono<AppEnv>();

/**
 * One read-only payload for the whole public site.
 * Wrapped in the Cache API (and by the edge) with an ETag for cheap 304s.
 */
publicRoutes.get("/bootstrap", async (c) => {
  const cache = caches.default;
  const key = bootstrapCacheKey(c.req.url);

  const cached = await cache.match(key);
  let body: string;
  let etag: string;
  let cacheControl: string;

  if (cached) {
    body = await cached.text();
    etag = cached.headers.get("etag") ?? `"${(await sha256Hex(body)).slice(0, 16)}"`;
    cacheControl = cached.headers.get("cache-control") ?? BOOTSTRAP_CACHE_CONTROL;
  } else {
    const data = await getBootstrap(c.env.DB);
    body = JSON.stringify(data);
    etag = `"${(await sha256Hex(body)).slice(0, 16)}"`;
    cacheControl = BOOTSTRAP_CACHE_CONTROL;

    const toCache = new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": cacheControl,
        ETag: etag,
      },
    });
    // Await the cache write so a content edit that purges the cache afterwards
    // cannot be overwritten by an older in-flight response.
    await cache.put(key, toCache);
  }

  const ifNoneMatch = c.req.header("if-none-match");
  if (ifNoneMatch) {
    const tags = ifNoneMatch.split(",").map((tag) => tag.trim());
    if (tags.includes(etag) || tags.includes("*")) {
      c.header("ETag", etag);
      c.header("Cache-Control", cacheControl);
      return c.body(null, 304);
    }
  }

  c.header("Content-Type", "application/json; charset=utf-8");
  c.header("Cache-Control", cacheControl);
  c.header("ETag", etag);
  return c.body(body, 200);
});

const BOOTSTRAP_CACHE_CONTROL = "public, max-age=0, s-maxage=60, stale-while-revalidate=300";
