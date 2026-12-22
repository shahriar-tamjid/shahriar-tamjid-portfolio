# PROJECT_REFERENCE.md — Shahriar Tamjid Portfolio + CMS (Current State)

> **Purpose:** source-accurate handoff/reference for this repository. An AI agent or developer should be able to understand the structure, routes, API surface, schema, auth flow, scripts and current state from this file alone.

---

## 1) Project Identity

- **Package:** `shahriar-tamjid-portfolio` (v1.0.0, private)
- **Type:** Full-stack single-page app + private CMS on one Cloudflare Worker (Hono) with D1
- **Owner / site identity (seed data):**
  - Name: `Shahriar Tamjid`, first name `Tamjid`, role `Systems Architect`
  - Tagline: `Building scalable systems with clean, reliable engineering.`
  - Bio: `I build full-stack applications and engineer the data-intensive systems behind them. ...`
  - Email: `shahriartamjid@gmail.com`, status `Available for work`
  - Socials: GitHub, LinkedIn, X (Twitter), Instagram
- **Live URL:** `https://shahriar-tamjid-portfolio.shahriartamjid.workers.dev`
- **Branch:** `main` (the CMS is merged into the default branch)

---

## 2) Current State

- Public site is behaviourally and visually identical to the original React portfolio (Playwright visual baselines unchanged; `globals.css` unchanged).
- All public content is editable from `/admin` (settings, 63 page-copy strings, socials, nav, tech logos, projects, services, store, blog, CV, media).
- Local: `npm run db:reset:local` → `npm run dev` (port 5173). Build/preview: `npm run build` → `npm run preview` (port 4173).
- Tests passing locally: `tsc` (client + worker), ESLint, Vitest (5 files, 45 tests), Playwright (mobile/tablet/desktop visual + behaviour, admin E2E, accessibility; 50 passed, 5 skipped by design).
- Remote: D1 `portfolio-db` created (`d9db8a4d-9b9f-49fd-ad68-16f17f47a606`), migrations + seed applied, Worker deployed, production GitHub OAuth App configured (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `SESSION_SECRET`), `scripts/smoke.ts` green.
- **Pending:** the live GitHub sign-in check at `/admin` (Human Checkpoint D).

---

## 3) Tech Stack

- **Runtime/UI:** React 19, React Router 7 (`BrowserRouter`), TanStack Query 5, Zod 4, `@dnd-kit` (core/sortable/utilities), Motion, Lenis
- **Worker:** Hono 5, `@hono/zod-validator`, Hono `secureHeaders`, Drizzle ORM 0.45 + `drizzle-kit`, Cloudflare Workers Static Assets, D1, Cache API, Web Crypto (HMAC + SHA-256)
- **Build/tooling:** Vite 7, `@cloudflare/vite-plugin@1.72.3`, TypeScript 5.8 (strict), Tailwind v4, ESLint 10 (flat), Prettier, Vitest 5 + `@cloudflare/vitest-plugin@1.13.0`, Playwright (`@playwright/test`, `@axe-core/playwright`), wrangler 4, tsx
- **TypeScript projects:** `tsconfig.json` (solution refs) → `tsconfig.client.json` (DOM, alias `@/*` → `src/client`, `@shared/*` → `src/shared`) and `tsconfig.worker.json` (workers-types, alias `@shared/*`)

---

## 4) Scripts (`package.json`)

| Script | Purpose |
| --- | --- |
| `dev` | Vite + Cloudflare plugin dev server (SPA + Worker + local D1) on 5173 |
| `build` | `tsc` client + worker, then `vite build` → `dist/client` and `dist/server` |
| `preview` | Serve the built Worker + assets (port 4173) |
| `typecheck` | `tsc -p tsconfig.client.json && tsc -p tsconfig.worker.json` |
| `lint` / `format` | ESLint / Prettier |
| `test:unit` | `vitest run` |
| `test:e2e` | `playwright test` (all suites) |
| `test:visual` | `playwright test visual` |
| `db:generate` | Drizzle migration from schema |
| `db:migrate:local` / `remote` | Apply migrations |
| `db:seed:local` / `remote` | Generate + apply idempotent seed SQL |
| `db:reset:local` | Wipe local D1, migrate, seed |
| `deploy` | Build + remote migrate + `wrangler deploy` |
| `smoke` | `tsx scripts/smoke.ts <base-url>` |

Other scripts: `scripts/create-test-session.ts` (local-only test session helper), `scripts/backup.sh` (dated D1 export).

---

## 5) Project Structure

```text
src/
├── client/
│   ├── admin/
│   │   ├── AdminApp.tsx            # lazy admin root: routes, auth guard, shell, sidebar, noindex meta
│   │   ├── admin.css               # all admin styles, every rule scoped under .admin-root
│   │   ├── components/             # ui.tsx (Toast, Modal, ConfirmDialog, Field, guards), SortableList.tsx,
│   │   │                           # ImagePicker.tsx, UploadPanel.tsx (optimiser UI), FormKit.tsx, CollectionList.tsx
│   │   ├── lib/                    # adminApi.ts (fetch helpers), optimise.ts (canvas resize + WebP)
│   │   └── pages/                  # LoginPage, DashboardPage, SettingsPage + SettingsLists, CopyPage,
│   │                               # ProjectsPages, ServicesPages, StorePages, BlogPages, CvPage, MediaPage
│   ├── components/                 # Navbar, Footer, ProjectCard, Reveal
│   ├── hooks/useBootstrap.ts       # useBootstrap, useBootstrapData, useCopy
│   ├── layouts/RootLayout.tsx      # Navbar + Outlet + Footer + Lenis + title/meta sync
│   ├── lib/                        # api.ts (apiFetch, ApiRequestError, fetchBootstrap), queryClient.ts
│   ├── pages/                      # Home, Projects, ProjectDetail, Services, Store, Blog, BlogDetail, Cv, NotFound
│   ├── styles/globals.css          # original design system (unchanged)
│   ├── App.tsx                     # routes; /admin/* lazy, outside RootLayout
│   └── main.tsx                    # prefetch bootstrap (skipped on /admin)
├── shared/
│   ├── schemas.ts                  # DTO interfaces, bootstrapSchema, all input Zod schemas, media constants
│   └── copy-defaults.ts            # 63 page-copy defaults, PAGE_COPY_GROUPS, defaultCopy, fillTemplate, formatPostDate
└── worker/
    ├── index.ts                    # Worker export (fetch handler)
    ├── app.ts                      # createApp(): security headers, logging, routes, JSON 404/errors
    ├── env.ts                      # Env bindings, AdminUser, AppEnv
    ├── db/                         # schema.ts (Drizzle tables), client.ts
    ├── middleware/                 # auth.ts (requireAdmin, sessionCookieName), csrf.ts, rateLimit.ts, validate.ts
    ├── routes/
    │   ├── public.ts               # GET /api/public/bootstrap (Cache API + ETag/304)
    │   ├── auth.ts                 # /api/auth/github/login, /callback, /logout, /me
    │   ├── admin/index.ts          # all /api/admin/* routes
    │   ├── media.ts                # GET /media/:key
    │   └── adminHtml.ts            # /admin* HTML with CSP + X-Robots-Tag
    └── services/                   # content.ts, cache.ts, session.ts, audit.ts, slug.ts, media.ts
migrations/0000_sloppy_gwen_stacy.sql
scripts/                            # seed-data.ts, seed-sql.ts, seed.ts, create-test-session.ts, smoke.ts, backup.sh
test/                               # setup.ts, helpers.ts, seed/public/auth/admin/media tests
e2e/                                # baselines/, helpers.ts, visual.spec.ts, behaviour.spec.ts, admin.spec.ts, a11y.spec.ts
docs/ADR/                           # 0001–0006
.github/workflows/ci.yml
wrangler.jsonc, vite.config.ts, vitest.config.ts, playwright.config.ts, drizzle.config.ts, eslint.config.js
```

---

## 6) Routes

### Public SPA (inside `RootLayout`)
`/` · `/projects` · `/projects/:slug` · `/services` · `/store` · `/blog` · `/blog/:slug` · `/cv` · `*` (404)

### Admin SPA (`/admin/*`, outside `RootLayout`, lazy-loaded chunk)
`/admin/login` (public) · `/admin` dashboard · `/admin/settings` · `/admin/copy` · `/admin/projects` (+`/new`, `/:id`) · `/admin/services` (+`/new`, `/:id`) · `/admin/store` (+`/new`, `/:id`) · `/admin/blog` (+`/new`, `/:id`) · `/admin/cv` · `/admin/media` · other → admin 404

Worker routing (`wrangler.jsonc`): `run_worker_first` = `/api/*`, `/media/*`, `/admin`, `/admin/*`; everything else from the `ASSETS` binding with SPA fallback.

---

## 7) API Surface

### Public
- `GET /api/health` → `{ ok: true, service, time }`
- `GET /api/public/bootstrap` → full `BootstrapDTO`; headers `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=300`, `ETag`; `If-None-Match` → 304; cached in `caches.default` (write awaited before reply); `no-store` never
- `GET /media/:key` → bytes from `media_blobs`; `Cache-Control: public, max-age=31536000, immutable`, `ETag: "<16 hex>"`, `X-Content-Type-Options: nosniff`; SVG adds `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox`; 304 on `If-None-Match` before touching D1; key regex `^[a-f0-9]{16}-[a-z0-9-]+\.[a-z0-9]+$`

### Auth (`/api/auth`)
- `GET /github/login` → sets signed `admin_oauth_state` cookie (state + PKCE verifier, 600 s), redirects to GitHub (scope `read:user`, `allow_signup=false`); 503 `not_configured` if client id/secret missing; rate limited
- `GET /github/callback` → verifies state, exchanges code (PKCE), fetches GitHub user, compares **numeric `id`** with `ADMIN_GITHUB_ID`; creates session row, sets `admin_session` (local) or `__Host-admin_session` (Secure, HttpOnly, SameSite=Lax, Path=/, 7 days) cookie, redirects `/admin`; failures redirect `/admin/login?error=<code>` (`oauth_failed`, `invalid_state`, `not_authorised`)
- `POST /logout` → deletes session row + clears cookie
- `GET /me` → `{ authenticated: boolean, user?: { githubId, githubLogin, avatarUrl } }`

### Admin (`/api/admin/*`, `requireAdmin` + `csrfProtection` on every request)
All mutations write `audit_log`; content mutations call `purgeBootstrapCache`. Errors: `{ error, message?, fields?, references? }`.

- Settings: `GET /settings`, `PUT /settings`
- Page copy: `GET /copy`, `PUT /copy` (`{ values }`)
- Dashboard: `GET /dashboard` (counts, drafts, last 10 audit rows, media usage)
- Collections (projects, services, store, blog): `GET /<c>`, `GET /<c>/:id`, `POST /<c>`, `PUT /<c>/:id`, `PUT /<c>/:id/status`, `POST /<c>/:id/duplicate`, `DELETE /<c>/:id`, `PUT /<c>/reorder` (`{ ids }`)
- Lists: `GET/POST /socials`, `PUT/DELETE /socials/:id`, `PUT /socials/reorder`; same for `/nav` and `/tech-logos`
- CV: `GET /cv`; `POST /cv/{education,experience,certifications,skills}`, `PUT/DELETE /cv/<section>/:id`, `PUT /cv/<section>/reorder`
- Media: `GET /media` (`{ items, usedBytes, quotaBytes }`), `POST /media` (multipart: `file`, optional `alt`, `width`, `height`), `PATCH /media/:id` (`{ alt }`), `DELETE /media/:id` (409 `in_use` with `references` when referenced)

Validation failures return 400 `{ error: "validation_failed", fields: { field: [msg] } }`. CSRF failures return 403 `csrf_failed`.

---

## 8) Database Schema (D1, migration `0000_sloppy_gwen_stacy.sql`)

| Table | Key columns |
| --- | --- |
| `site_settings` | id=1, name, first_name, role, tagline, bio, email, availability_status, hero_image, navbar_image, meta_title, meta_description, updated_at |
| `socials` | id, platform, label, url, position, visible |
| `nav_items` | id, label, path, position, visible |
| `page_copy` | id, key (unique), value, updated_at |
| `tech_logos` | id, name, image_url, position |
| `projects` | id, slug (unique), title, description, image, badge, details (JSON), stack (JSON), live_url, status, position, created_at, updated_at |
| `services` | id, title, description, badge, icon, status, position, created_at, updated_at |
| `store_items` | id, slug (unique), title, description, price, old_price, image, badge, affiliate_url, status, position, created_at, updated_at |
| `blog_posts` | id, slug (unique), title, description, published_on, image, tag, badge, content (JSON), status, position, created_at, updated_at |
| `cv_education` | id, title, institution, location, start_year, end_year, position |
| `cv_experience` | id, role, company, location, start_year, end_year (nullable), description, position |
| `cv_certifications` | id, title, url, position |
| `cv_skills` | id, name, position |
| `media` | id (uuid), key (unique), filename, mime, size_bytes, width, height, alt, sha256 (unique), created_at |
| `media_blobs` | media_id (PK, FK cascade), data (base64 TEXT) |
| `sessions` | id (uuid), token_hash (unique), github_id, github_login, avatar_url, expires_at (ms), created_at |
| `audit_log` | id, action, entity, entity_id, github_id, created_at |

Indexes on `(status, position)` for projects/services/store_items/blog_posts.

---

## 9) Auth Flow

1. `/admin/login` → “Continue with GitHub” → `loginWithGitHub(next)` stores `next` in `sessionStorage` and navigates to `/api/auth/github/login`.
2. Worker sets signed state+PKCE cookie, redirects to GitHub.
3. GitHub redirects to `/api/auth/github/callback`; Worker validates state, exchanges code, loads GitHub user, checks `String(user.id) === ADMIN_GITHUB_ID`.
4. Session row created (token stored hashed), cookie set (`admin_session` on localhost/127.0.0.1, `__Host-admin_session` otherwise — chosen by `PUBLIC_ORIGIN`), redirect `/admin`.
5. Admin shell calls `/api/auth/me`. Unauthenticated → redirect `/admin/login?next=<path>`; authenticated → returns to stored `next` path.
6. Any admin API 401 dispatches `admin:unauthorized`; the shell clears `["admin","me"]` and redirects to login with `next`.
7. Logout deletes the session row and cookie.

Rate limit: in-memory 20 requests/min per IP on login and callback.

---

## 10) Media Pipeline

- Client optimiser (`src/client/admin/lib/optimise.ts`): `createImageBitmap` → canvas resize (max edge 1600) → WebP at q 0.82 (steps 0.72/0.62/0.5 to reach ≤ 400 KB; shrinks edge 25 % if still too big) → SVG/GIF pass through → keep original only if ≤ 1.5 MB → if re-encode is larger, keep original.
- Upload: `UploadPanel` (drag/drop or file input) → `uploadMediaWithProgress` (XHR with progress) → `POST /api/admin/media`.
- Server: size cap `MEDIA_MAX_BYTES = 1_500_000`; magic-byte sniff (JPEG/PNG/WebP/AVIF/GIF/SVG); SHA-256 dedupe returns existing row (`deduplicated: true`); quota 300 MB (`MEDIA_QUOTA_BYTES`, 80 % warn); key `<sha256[0:16]>-<sanitised-name>`; batch insert `media` + `media_blobs`.
- References checked on delete: `site_settings.hero_image/navbar_image`, `projects.image`, `store_items.image`, `blog_posts.image`, `tech_logos.image_url`.

Styling rule: `globals.css` is unchanged; all admin CSS lives in `src/client/admin/admin.css` with every selector under `.admin-root`. Public entry chunk before CMS: `index-*.js` 440.24 kB (gzip 136.50 kB); after: ~475 kB (gzip ~147 kB), with the admin split into lazy chunks (`AdminApp-*`, pages, `SortableList-*`, `admin.css` separate).

---

## 11) Tests

- **Vitest** (`vitest.config.ts`, Workers plugin, `test/setup.ts` applies migrations + seed once): `seed.test.ts`, `public.test.ts`, `auth.test.ts` (fetch stub for GitHub), `admin.test.ts` (CRUD, validation, reorder, status, duplicate, audit, purge, CV), `media.test.ts` (upload, spoof, oversize, dedupe, quota, delete-in-use, SVG CSP, 304, list never selects blobs).
- **Playwright** (`playwright.config.ts`, preview server on 4173, projects mobile 390×844 / tablet 820×1180 / desktop 1440×900, `workers: 1`): `visual.spec.ts` (9 routes per viewport, `maxDiffPixelRatio 0.002`, baselines under `e2e/baselines/<platform>/` — `win32` and `linux`), `behaviour.spec.ts`, `admin.spec.ts` (desktop only, restore after each test), `a11y.spec.ts` (desktop only, axe serious/critical = fail).
- **Test session helper:** `scripts/create-test-session.ts` inserts a session into local D1 only and prints the cookie; it resolves `ADMIN_GITHUB_ID`, `PUBLIC_ORIGIN` and so the cookie name (`admin_session` or `__Host-admin_session`) from `.dev.vars` or `wrangler.jsonc`, matching the Worker. No bypass exists in Worker code.
- **CI:** `.github/workflows/ci.yml` — `npm ci`, `db:reset:local`, lint, typecheck, vitest, build, Playwright Chromium, full Playwright suite on PRs/pushes.

---

## 12) Environment / Bindings

| Name | Kind | Local | Remote |
| --- | --- | --- | --- |
| `DB` | D1 binding | local D1 (`.wrangler/state/v3/d1`) | `portfolio-db` (`d9db8a4d-9b9f-49fd-ad68-16f17f47a606`) |
| `ASSETS` | Fetcher | dist/client via plugin | uploaded assets |
| `GITHUB_CLIENT_ID` | var | dev OAuth app id | `Ov23lim5UQCWXf4okFrL` (production OAuth app) |
| `GITHUB_CLIENT_SECRET` | secret | `.dev.vars` | `wrangler secret put GITHUB_CLIENT_SECRET` |
| `ADMIN_GITHUB_ID` | var | `.dev.vars` | `65736523` |
| `SESSION_SECRET` | secret | `.dev.vars` | `wrangler secret put SESSION_SECRET` |
| `PUBLIC_ORIGIN` | var | `http://localhost:5173` | `https://shahriar-tamjid-portfolio.shahriartamjid.workers.dev` |

`.dev.vars` is gitignored. Note: `wrangler deploy` uploads the config generated by the last `npm run build` (`dist/server`), so rebuild after changing `wrangler.jsonc` vars.

---

## 13) Deployment & Operations

```bash
npm run build && npx wrangler deploy
npx tsx scripts/smoke.ts https://shahriar-tamjid-portfolio.shahriartamjid.workers.dev
./scripts/backup.sh
```

See `README.md` for full deployment, backup/restore, free-tier limits and troubleshooting.

---

## 14) Known Quirks

- `@cloudflare/vite-plugin` pinned to 1.72.3 (v2 changes config format).
- `@cloudflare/vitest-plugin` replaces `@cloudflare/vitest-pool-workers` (Vitest 5 support); no `fetchMock` — tests stub `globalThis.fetch`.
- `style`/`className` inline styles are used in admin TSX alongside `admin.css`.
- Admin E2E mutates local D1 and restores every change; a killed run may need `npm run db:reset:local`.
- The public home shows `availabilityStatus`, `firstName`, `role`, `bio` from settings; `tagline` is stored and editable but not rendered on the public site (same as the original site).
- Base64 media means the 1.5 MB cap is 1,500,000 bytes (D1 value limit 2,000,000); see ADR 0004 for the R2 migration path.
- Bootstrap responses use `stale-while-revalidate` for shared caches; the browser client fetches with `cache: "no-cache"` so it always revalidates with the ETag.
- Tags (`v*`) and pushes are manual; work is on `main`, or on short-lived branches merged by pull request.
