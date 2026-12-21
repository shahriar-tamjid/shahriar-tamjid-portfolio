# ADR 0002 — D1 + Drizzle for content, media, sessions and audit

- Status: Accepted
- Date: 2026-12-21

## Context

The CMS needs a relational store for content, ordered lists, media bytes, sessions and an audit trail. It must sit on the free tier (no card) and work in local dev and tests. Options were D1 (SQLite at the edge), KV, Durable Objects, Hyperdrive + Postgres, or an external hosted database.

## Decision

Use **Cloudflare D1** (binding `DB`, database `portfolio-db`) with **Drizzle ORM**:

- `src/worker/db/schema.ts` defines every table; `drizzle-kit generate` writes SQL migrations into `migrations/`.
- `src/worker/services/content.ts` (bootstrap query) and `src/worker/services/session.ts` use Drizzle through `src/worker/db/client.ts`.
- The admin routes use D1 prepared statements directly for simple single-table work (CRUD, ordering, `batch` for multi-statement writes).
- Seeds are plain SQL (`scripts/seed.ts` → `scripts/seed-sql.ts` → `.seed/seed.sql`) applied with `wrangler d1 execute`; every seed insert is `INSERT OR IGNORE`, so it is idempotent.

## Why not KV / Durable Objects / external Postgres

- KV has no transactions, no ordering and a slow propagation delay; it is a cache, not a database.
- Durable Objects require a paid plan for SQLite-backed objects in practice and add complexity for no benefit here.
- An external Postgres adds a second vendor, credentials and network latency, and is not free of a card for this size.

## Consequences

- Local D1 state lives in `.wrangler/state/v3/d1` and is shared by `npm run dev`, `npm run preview`, tests and `scripts/create-test-session.ts`.
- Unit tests run against a real D1 binding via `@cloudflare/vitest-plugin`; migrations and seed run in `test/setup.ts`.
- D1 free tier limits: 5 million rows read per day, 100,000 rows written per day, 5 GB total storage. The site reads one bootstrap payload per cache miss (served from Cache API/edge for up to 60 s) and one row per `GET /media/:key` cache miss, so normal traffic is well within the limits.
- D1 Time Travel (7 days on free) gives a quick point-in-time undo; `scripts/backup.sh` exports dated SQL files for longer retention.
- Delete never leaves holes in `position`: deletes run `compactPositions`, and reorders run inside a single `DB.batch` (`applyOrder`).
