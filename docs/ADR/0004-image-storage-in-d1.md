# ADR 0004 — Images stored in D1 (base64 TEXT), not R2

- Status: Accepted
- Date: 2026-12-21

## Context

The site needs editable images (hero, navbar, project, store, blog, tech logos) with no payment card. R2 needs a card on file even for the free tier, so it is out. Options inside D1: store bytes as `BLOB` or as base64 `TEXT`. Images must be served safely, cached hard and never transformed on the server.

## Decision

Store image metadata in `media` and bytes in `media_blobs.data` as **base64 `TEXT`**, inserted in one `DB.batch()` with the metadata row.

- Client-side optimiser (`src/client/admin/lib/optimise.ts`): resize so the longest edge is ≤ 1600 px, re-encode to WebP at quality 0.82 (step down to stay ≤ 400 KB, shrink the edge if still too big), pass SVG and GIF through unchanged, offer "keep original" only when the original is ≤ 1.5 MB.
- Server cap: 1,500,000 bytes per file (1.5 MB). Type is verified by magic bytes (`sniffImageMime`), never by the client header. SHA-256 dedupes identical content.
- Key format `<first 16 hex of sha256>-<sanitised-name>.<ext>`; URLs are content-addressed, so `/media/:key` is immutable (`Cache-Control: public, max-age=31536000, immutable`, `ETag` = content hash, `If-None-Match` → 304 without reading the blob).
- Cache API in front of D1 (`caches.default`), so D1 is read at most once per edge location per image.
- SVG responses add `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox`. All responses add `X-Content-Type-Options: nosniff`.
- Delete removes both rows only when no content references the URL; otherwise it returns 409 with the list of references.
- Soft quota: 300 MB total (`MEDIA_QUOTA_BYTES`), 80 % warn threshold in the UI, upload refused with 413 above the quota.

## BLOB vs base64 benchmark

Base64 costs **+33 % bytes** (4 characters per 3 bytes) and needs encode/decode on read and write:

| Raw image size | Base64 TEXT in D1 | Stored overhead |
| --- | --- | --- |
| 100 KB | 133 KB | +33 KB |
| 400 KB (optimiser target) | 533 KB | +133 KB |
| 1,000 KB | 1.33 MB | +333 KB |
| 1,500,000 B (hard cap) | 2,000,000 B | +500,000 B |

D1 limits a single string/BLOB value to 2,000,000 bytes. The hard cap is therefore set to **1,500,000 bytes** (decimal 1.5 MB) so that the base64 value lands exactly on that limit, not above it.

Why base64 won for now:

- D1's REST/CLI paths (`wrangler d1 execute`, `d1 export`) show TEXT values clearly and SQL dumps stay portable; base64 worked with the Drizzle schema and local/remote tooling without binary-binding caveats.
- The optimiser target (≤ 400 KB → ~533 KB stored) is far below the value limit for everyday images.
- Writes and reads are atomic with the metadata row in one batch.

Measured locally on the test D1: a 400 KB image round-trips through `/media/:key` with the same bytes and a 304 on `If-None-Match`; the 1,500,000-byte boundary is enforced by `test/media.test.ts`. A full BLOB binding benchmark on the remote database was not run because the smaller base64 path already satisfies the caps with margin for normal images; the hard-cap boundary (exactly 2,000,000 base64 chars) is the item to re-check if uploads near the cap ever fail.

## Migration path to R2 (if a card is ever added)

1. Create a bucket (`wrangler r2 bucket create portfolio-media`) and bind it as `MEDIA`.
2. Backfill: `SELECT m.key, b.data FROM media m JOIN media_blobs b ON b.media_id = m.id`, decode base64 to bytes and `MEDIA.put(key, bytes, { httpMetadata: { contentType } })`.
3. Change `/media/:key` to read `caches.default` → `MEDIA.get(key)` → 404 and keep every header/ETag rule.
4. Change upload to `MEDIA.put` before inserting the `media` row; on failure delete the object.
5. Drop `media_blobs` in a later migration once the copy is verified.

The public URL shape (`/media/:key`), caching headers and admin API stay the same during the migration.
