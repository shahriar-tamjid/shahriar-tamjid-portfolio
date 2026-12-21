# ADR 0001 — Cloudflare Workers Static Assets instead of Pages

- Status: Accepted
- Date: 2026-12-21

## Context

The portfolio needs a public SPA, a Hono API, `/media/:key` image serving and a private `/admin` SPA. The free tier must cover everything without a payment card. Cloudflare offers two ways to do this: Pages (with Pages Functions) or a single Worker with Static Assets. The build tool is `@cloudflare/vite-plugin`.

## Decision

Use **one Worker** (`shahriar-tamjid-portfolio`) with Workers Static Assets:

- The Vite plugin builds `dist/client` and the Worker bundle from `src/worker/index.ts`.
- `wrangler.jsonc` binds the asset store as `ASSETS`, sets `not_found_handling: "single-page-application"`, and runs the Worker first for `/api/*`, `/media/*`, `/admin` and `/admin/*`.
- Every other path is served straight from the asset store at no Worker cost.
- `/admin*` HTML is fetched from `ASSETS` inside the Worker so the response can carry a strict Content-Security-Policy and `X-Robots-Tag: noindex, nofollow`.

## Consequences

- One deploy, one URL (`*.workers.dev`), one set of logs and one config file.
- Local dev (`npm run dev`) and preview (`npm run preview`) run the exact Worker runtime through the plugin.
- Pages Functions are not used, so there is no second platform or build pipeline.
- Version pin: `@cloudflare/vite-plugin@1.72.3` (v2 changes the config format to `cloudflare.config.ts` and drops `wrangler.jsonc`). The test pool is `@cloudflare/vitest-plugin@1.13.0` instead of `@cloudflare/vitest-pool-workers`, which does not work with Vitest 5.
- SPA fallback means unknown paths return `index.html`; the client router shows the 404 page.
