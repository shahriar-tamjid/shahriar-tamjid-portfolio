# Shahriar Tamjid — Portfolio + private CMS

A personal portfolio with a private content manager. The public site is a React 19 SPA rendered from one content payload. The CMS at `/admin` edits every text, image, list and CV entry in place. Everything runs on one Cloudflare Worker with D1 on the free tier (no payment card, no R2).

---

## What is in the box

- **Public site** (`/`, `/projects`, `/projects/:slug`, `/services`, `/store`, `/blog`, `/blog/:slug`, `/cv`, 404): visually identical to the original React portfolio. Content comes from `GET /api/public/bootstrap`.
- **Private CMS** (`/admin`): GitHub sign-in for one allow-listed numeric account, dashboard, site settings, page copy, projects, services, store, blog, CV, media library with a client-side image optimiser.
- **Worker API** (Hono): public bootstrap with ETag + Cache API, `/media/:key` immutable image serving from D1, `/api/admin/*` with Zod validation, audit log and cache purge.
- **Storage**: D1 (SQLite) for content, media bytes, sessions and audit log. Drizzle ORM for schema and migrations.
- **Tests**: Vitest against a real D1 binding (Workers plugin), Playwright visual regression (3 viewports × 9 routes), behaviour checks, admin E2E and an axe-core accessibility smoke. CI on GitHub Actions.

---

## Architecture

```text
Browser
  │
  ├── GET /                 ──► Worker (Hono) ──► ASSETS binding (dist/client/index.html)
  ├── GET /admin, /admin/*  ──► Worker ──► ASSETS /index.html + CSP + X-Robots-Tag: noindex
  ├── GET /api/public/bootstrap ──► Cache API ──► D1 (Drizzle) ──► JSON + ETag (304)
  ├── GET /media/:key       ──► Cache API ──► D1 media + media_blobs (base64 TEXT)
  ├── /api/auth/github/*    ──► GitHub OAuth (PKCE) ──► D1 sessions ──► HttpOnly cookie
  └── /api/admin/*          ──► requireAdmin + Origin check ──► Zod ──► D1 ──► audit ──► cache purge
                                                     │
                                             GitHub API (numeric user id check)

Local dev / tests
  vite + @cloudflare/vite-plugin  ──►  workerd  ──►  local D1 (.wrangler/state/v3/d1)
  Vitest + @cloudflare/vitest-plugin ──► in-memory D1 with migrations + seed
  Playwright ──► preview server (built Worker) + create-test-session script (local D1 only)
```

Key decisions are in `docs/ADR/`:

| ADR | Topic |
| --- | --- |
| 0001 | Workers Static Assets instead of Pages |
| 0002 | D1 + Drizzle |
| 0003 | Server-side session cookie instead of JWT |
| 0004 | Images in D1 (base64), optimiser and migration path to R2 |
| 0005 | One bootstrap payload for the public site |
| 0006 | Typed fetch client instead of `hc<AppType>` |

---

## Local setup (macOS and Windows)

Requirements: Node.js 20+ (22 recommended), npm, git, and Chromium for Playwright.

Both systems use the same commands. On Windows, run them in Git Bash (the `db:reset:local` script uses `rm -rf`).

```bash
git clone https://github.com/shahriar-tamjid/shahriar-tamjid-portfolio.git
cd shahriar-tamjid-portfolio
npm ci
npx playwright install chromium
cp .dev.vars.example .dev.vars   # fill in the values (see the table below)
npm run db:reset:local           # create local D1, apply migrations, seed content
npm run dev                      # http://localhost:5173 (site + API + /admin)
```

Notes for each system:

- **macOS:** `npx playwright install chromium` is enough; you do not need `--with-deps`. If Node.js is missing, install it with `brew install node@22` or from nodejs.org.
- **Windows:** use Git Bash, not PowerShell or cmd, for the copy, reset and test scripts. `npm run dev` and `npm run preview` also work from Git Bash.
- **Both:** copy the `.dev.vars` file from your other machine by hand (it is gitignored and never goes through git), or create the values again as described below. Do not commit it.

Local `/admin` sign-in needs a **development** GitHub OAuth App:

- Homepage URL: `http://localhost:5173`
- Authorization callback URL: `http://localhost:5173/api/auth/github/callback`

Put its client ID and client secret in `.dev.vars`. The production OAuth App (in `wrangler.jsonc`) only accepts the live callback URL, so it will not work on localhost. Without a dev app you can still work on the admin UI by inserting a local session:

```bash
npx tsx scripts/create-test-session.ts          # prints: admin_session=<token>
```

Set that cookie for `http://127.0.0.1:4173` (preview) or `http://localhost:5173` (dev) and open `/admin`.

### Environment variables

| Name | Type | Where | Purpose |
| --- | --- | --- | --- |
| `GITHUB_CLIENT_ID` | var | `wrangler.jsonc` / `.dev.vars` | GitHub OAuth App client ID |
| `GITHUB_CLIENT_SECRET` | secret | `wrangler secret` / `.dev.vars` | GitHub OAuth App client secret |
| `ADMIN_GITHUB_ID` | var | same | Numeric GitHub user ID of the only admin |
| `SESSION_SECRET` | secret | same | HMAC key for the OAuth state cookie |
| `PUBLIC_ORIGIN` | var | same | `http://localhost:5173` locally, live origin in production |

`.dev.vars` is gitignored. Never commit secrets.

---

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite + Worker dev server on port 5173 |
| `npm run build` | Typecheck client + worker, then Vite build to `dist/client` and Worker bundle |
| `npm run preview` | Serve the built site with the real Worker runtime (port 4173) |
| `npm run typecheck` | `tsc` for client and worker projects |
| `npm run lint` | ESLint (flat config) |
| `npm run format` | Prettier |
| `npm run test:unit` | Vitest: seed, public bootstrap, media, auth and admin API tests |
| `npx playwright test` | Visual regression + behaviour + admin E2E + accessibility |
| `npm run test:visual` | Visual regression only |
| `npm run db:generate` | Generate a Drizzle migration from `src/worker/db/schema.ts` |
| `npm run db:migrate:local` / `remote` | Apply migrations to local / remote D1 |
| `npm run db:seed:local` / `remote` | Build seed SQL and apply it (idempotent) |
| `npm run db:reset:local` | Wipe local D1, migrate, seed |
| `npm run deploy` | Build, apply remote migrations, `wrangler deploy` |
| `npm run smoke -- <url>` | Post-deploy smoke test (`scripts/smoke.ts`) |
| `./scripts/backup.sh` | Export remote D1 to `backups/portfolio-db-<date>.sql` |

### Tests in detail

- `test/setup.ts` applies migrations and the seed to the test D1 once per worker.
- `test/*.test.ts` call the Hono app directly (`app().request(..., testEnv())`): bootstrap shape and cache headers, auth flow with a stubbed GitHub `fetch`, admin CRUD / validation / reorder / audit / cache purge, media upload (spoofed type, oversize, dedupe, quota, delete-in-use refusal, SVG CSP, 304).
- `e2e/visual.spec.ts` compares full-page screenshots against `e2e/baselines/<platform>/{mobile,tablet,desktop}` (tolerance `maxDiffPixelRatio: 0.002`). Font rasterisation differs between operating systems, so baselines are kept per platform: `win32` (local Windows) and `linux` (CI on Ubuntu). Regenerate the ones for your platform with `npx playwright test visual --update-snapshots`.
- `e2e/behaviour.spec.ts` checks navbar, mobile menu, Lenis scroll reset, reveal animations, hover and sponsored links.
- `e2e/admin.spec.ts` signs in with `scripts/create-test-session.ts` (it picks the cookie name and admin GitHub ID from `.dev.vars` or `wrangler.jsonc`, the same way the Worker does) and walks through: edit settings → public home; draft project hidden → publish → live detail page; keyboard reorder → public order; upload → select in blog post → public page → in-use delete refused → delete after unlink; page copy edit → public heading; logout → admin locked; non-admin account → 403. Each test restores what it changed.
- `e2e/a11y.spec.ts` runs axe-core on the admin login page, dashboard, projects list and mobile menu (fails on serious/critical).

The admin and accessibility specs run only in the desktop project (`playwright.config.ts` `testIgnore`).

---

## How to add a new content type end to end

Example: a new "testimonials" collection.

1. **Schema**: add a `testimonials` table in `src/worker/db/schema.ts` (include `id`, `status`, `position`, `created_at`, `updated_at`), run `npm run db:generate`, check the SQL in `migrations/`.
2. **Shared types and validation**: add `PublicTestimonialDTO`, the field on `BootstrapDTO`/`bootstrapSchema`, and `testimonialInputSchema` in `src/shared/schemas.ts`.
3. **Public content**: include published rows ordered by `position` in `getBootstrap` (`src/worker/services/content.ts`).
4. **Seed**: add seed rows in `scripts/seed-data.ts` and a statement in `scripts/seed-sql.ts`, then `npm run db:reset:local`.
5. **Admin API**: copy the Projects block in `src/worker/routes/admin/index.ts` (list, get, create, update, status toggle, duplicate, delete, reorder) with `writeAudit` and `purge` calls.
6. **Admin UI**: add a list page using `CollectionListPage<T>` and an editor using `RecordLoader` + `FormActions` (see `src/client/admin/pages/ProjectsPages.tsx`), then add a route and sidebar link in `src/client/admin/AdminApp.tsx`.
7. **Public page/component**: read from `useBootstrapData()`; do not edit existing rules in `globals.css`.
8. **Tests**: add API assertions in `test/admin.test.ts`; if the public UI changes intentionally, update baselines only for that intentional change.

---

## Deployment (Cloudflare, free tier)

```bash
npx wrangler login                       # once per machine (same Cloudflare account)
npx wrangler d1 create portfolio-db      # copy the database_id into wrangler.jsonc (already done)
npx wrangler d1 migrations apply portfolio-db --remote
npm run db:seed:remote
npm run build && npx wrangler deploy     # prints https://<name>.<subdomain>.workers.dev
```

Then create a **production** GitHub OAuth App:

- Homepage URL: `https://<your-worker>.workers.dev`
- Authorization callback URL: `https://<your-worker>.workers.dev/api/auth/github/callback`

Set the vars/secrets (never paste secrets into chat or commit them):

```bash
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET        # generate with: openssl rand -base64 32
```

Update `wrangler.jsonc` `vars`: `GITHUB_CLIENT_ID`, `ADMIN_GITHUB_ID` (numeric id from `https://api.github.com/users/<username>` → `id`), `PUBLIC_ORIGIN` (the live origin). Redeploy, then:

```bash
npm run smoke -- https://<your-worker>.workers.dev
```

Finally open `https://<your-worker>.workers.dev/admin`, sign in with GitHub, edit one field and confirm the change on the public site.

Optional: enable Cloudflare **Workers Builds** Git integration to deploy on push to `main` (needs the same vars/secrets in the dashboard). Do not enable it unless you want auto-deploy.

---

## Backup and restore

- **Export**: `./scripts/backup.sh` runs `wrangler d1 export portfolio-db --remote --output backups/portfolio-db-<timestamp>.sql`. The export includes `media_blobs` (base64 images), so it can be large. Keep backups out of git (`backups/` is gitignored).
- **Restore**: `npx wrangler d1 execute portfolio-db --remote --file=<backup.sql>` on a fresh database (schema included in the export), or import selected statements.
- **Quick undo**: D1 Time Travel keeps the last 7 days on the free plan (`wrangler d1 time-travel restore portfolio-db --timestamp=...`).

---

## Free-tier limits and what happens at them

| Limit | Free plan | What happens here |
| --- | --- | --- |
| Worker requests | 100,000 / day | Site returns Cloudflare error once exceeded until the next day |
| Worker CPU | 10 ms / request | Image work is done in the browser; `/media` and bootstrap are cache-first and near-zero CPU |
| D1 rows read | 5,000,000 / day | Bootstrap and images hit Cache API first; a cache miss reads one payload or one blob |
| D1 rows written | 100,000 / day | Admin edits only; far below the limit |
| D1 storage | 5 GB total | App media quota is 300 MB soft limit (80 % warning, 413 above) |
| D1 value size | 2,000,000 bytes | Upload hard cap 1.5 MB (base64 → 2,000,000 chars) |
| Upload size | — | Client optimiser targets ≤ 400 KB WebP; server rejects > 1.5 MB with 413 |
| Cache purge failure | — | Edits may take up to 60 s (`s-maxage`) to appear |

---

## Troubleshooting

- **`/admin` shows a blank page in dev**: check `npm run build`/`npm run typecheck` and the browser console; admin assets are lazy chunks.
- **`wrangler d1 execute --local` says no migrations**: run `npm run db:migrate:local` first.
- **Cookie not set**: `__Host-` cookies need HTTPS and `PUBLIC_ORIGIN` without a trailing slash; locally the cookie is `admin_session`.
- **Login redirects to `/admin/login?error=not_authorised`**: the GitHub numeric ID does not match `ADMIN_GITHUB_ID`; run `curl https://api.github.com/users/<username>` and use `id`.
- **`invalid_state` on callback**: the 10-minute state cookie expired or the callback URL in the OAuth App is wrong.
- **Upload 413 `file_too_large`**: keep the optimised version (the optimiser never uploads more than 1.5 MB); "keep original" is disabled above the cap.
- **Upload 413 `quota_exceeded`**: delete unused images in the media library (delete is refused while an image is referenced).
- **Image delete 409 `in_use`**: the dialog lists every reference; remove the image there first.
- **Edits take a moment to appear**: the bootstrap cache purge failed; wait ≤ 60 s or edit again.
- **Playwright `networkidle` timeouts**: not used by the helpers; they wait on concrete page signals.
- **Tests mutate local content**: admin E2E restores every change; if a run is killed mid-test, run `npm run db:reset:local`.

---

## Project structure

```text
src/
├── client/                  # React SPA
│   ├── admin/               # lazy-loaded CMS (AdminApp, pages, components, lib, admin.css)
│   ├── components/          # Navbar, Footer, ProjectCard, Reveal
│   ├── hooks/useBootstrap.ts
│   ├── layouts/RootLayout.tsx
│   ├── lib/                 # api.ts, queryClient.ts
│   ├── pages/               # public pages
│   └── styles/globals.css   # public design system (unchanged)
├── shared/                  # schemas.ts (DTOs + Zod), copy-defaults.ts
└── worker/                  # Hono app, routes, middleware, services, db schema
migrations/                  # Drizzle SQL migrations
scripts/                     # seed, create-test-session, smoke, backup
test/                        # Vitest API tests
e2e/                         # Playwright specs + baselines
docs/ADR/                    # architecture decision records
```

See `PROJECT_REFERENCE.md` for the full current-state reference.
