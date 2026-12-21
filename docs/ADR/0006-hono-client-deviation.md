# ADR 0006 — Typed fetch client instead of Hono `hc<AppType>`

- Status: Accepted (deviation from the original build prompt)
- Date: 2026-12-21

## Context

The build prompt suggested sharing the Hono route types with the client through `hc<AppType>` for end-to-end type safety. The client build uses `tsconfig.client.json` with DOM types only. The Worker app's type graph references `D1Database`, `Fetcher`, `ExecutionContext` and other Workers-only globals.

## Decision

- The Worker still exports `AppType` from `src/worker/app.ts` for future use.
- The browser client uses a small typed wrapper (`src/client/lib/api.ts`: `apiFetch`, `ApiRequestError`) plus the shared DTO interfaces and Zod schemas in `src/shared/schemas.ts`.
- The admin client wraps that with `src/client/admin/lib/adminApi.ts` (`adminFetch`, resource helpers, upload with progress).

## Consequences

- The browser typecheck never needs Workers globals, and the public bundle never pulls Worker code or `hono/client`.
- Request and response shapes are still single-sourced through `src/shared/schemas.ts`, which both sides import.
- Route path typos are not caught at compile time; the Vitest API tests and the Playwright admin E2E suite cover every admin route instead.
