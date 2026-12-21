# ADR 0005 — One bootstrap payload for the public site

- Status: Accepted
- Date: 2026-12-21

## Context

The original React portfolio read all content from `src/data/site.ts` and some page-local arrays. With a CMS, the public site must fetch every editable value (settings, socials, nav, 63 page copy strings, tech logos, published projects/services/store/blog, CV) without a waterfall of per-resource requests, and without breaking the pixel-identical visual gate.

## Decision

One read-only endpoint: **`GET /api/public/bootstrap`**.

- Returns everything the public site needs, typed in `src/shared/schemas.ts` (`BootstrapDTO` + Zod `bootstrapSchema`).
- Only `status = 'published'` rows are included; each list is ordered by `position ASC, id ASC`.
- `src/shared/copy-defaults.ts` holds the compiled-in defaults for every page-copy key. The client falls back to them if a key is missing, so a missing row can never break a page.
- Headers: `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=300` and an `ETag` (first 16 hex of SHA-256 of the body). `If-None-Match` returns 304.
- The Worker caches the response in `caches.default`, and awaits the `cache.put` before replying so an older in-flight response cannot overwrite a newer purge.
- Every admin mutation purges the cache (`purgeBootstrapCache`). If a purge fails, edits still appear within 60 s (`s-maxage`).
- The client fetches with `cache: "no-cache"` so the browser always revalidates with the ETag (304 when unchanged). This stops the browser from serving a stale copy inside the `stale-while-revalidate` window after an edit.
- `main.tsx` prefetches the payload before React mounts; `/admin*` paths skip that prefetch.
- `/api/public/bootstrap` uses Drizzle (`services/content.ts`); it never selects `media_blobs`.

## Consequences

- One request per page load (often a 304) instead of 9+ endpoints.
- The public React components read `useBootstrapData()` / `useCopy()`; their markup and `globals.css` are unchanged, so the visual regression suite keeps passing.
- The payload grows with content size. Current seed payload is a few KB; it is capped in practice by the 100 projects / 100 posts limits of the shared list schemas. If it ever grows past ~200 KB, split the blog body or project details into per-item endpoints.
- The payload is public data only; drafts and admin fields are never included.
