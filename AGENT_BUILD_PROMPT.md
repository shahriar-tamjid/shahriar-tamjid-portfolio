# AGENT BUILD PROMPT — Portfolio CMS (Hono + Cloudflare Workers + D1)

You are acting as a **Senior Full-Stack Engineer and Senior Software Architect**. Your job is to turn the existing React portfolio in this repository into a maintainable full-stack system with a private CMS at `/admin`, then test it and deploy it to Cloudflare on the free tier.

Read this entire document before writing any code. Read `PROJECT_REFERENCE.md` second; it is the source of truth for the current state of the frontend.

British English in all prose, comments, commit messages and UI copy that you author.

---

## 0. Non-negotiable constraints

1. **The public frontend must not change visually or behaviourally.** Layout, spacing, typography, colours, animations (Motion reveals, hover effects, Lenis smooth scroll, navbar active pill), routes and copy must be pixel-identical to today. You may restructure files, but not what the user sees. Phase 1 builds the safety net that proves this; Phase 5 enforces it.
2. **Free tier only, and no payment card.** Cloudflare Workers (with Static Assets) and D1 only. **Do not use R2** (enabling it requires a card on file, which the owner declines); uploaded images are stored in D1 (see §1 and Phase 7). No paid add-ons, no third-party paid services. No KV, Durable Objects, Queues or Cloudflare Images unless there is a compelling free-tier reason, which you must state before using.
3. **Single deployable.** One Worker serves the React SPA as static assets and the Hono API. Cloudflare now recommends Workers Static Assets over Pages for new projects, so do **not** use Pages.
4. **Admin is private.** Only one GitHub account may ever log in, matched by **numeric GitHub user ID** (never by username or email).
5. **TypeScript strict everywhere.** No `any` without a justified comment. Shared types between client and worker. Validate every API input with Zod.
6. **Never commit secrets.** `.dev.vars`, `.env*`, tokens and `.wrangler/` must be gitignored before they exist.
7. **Do not ask the user questions you can answer yourself.** Stop and ask only at the explicit **HUMAN CHECKPOINT** markers below, or if you hit a genuine blocker.
8. Work on a feature branch (`feat/cms`), commit at the end of every phase with a clear message, and keep `npm run build` green at every commit.

---

## 1. Target architecture

```
Browser ──► Cloudflare Worker (single deployment)
              ├─ Static Assets  → Vite build output (React SPA, free, unlimited)
              │                   SPA fallback: unknown paths → index.html
              └─ Hono app (runs only for /api/* and /media/*)
                    ├─ /api/public/*   read-only content for the portfolio (cached)
                    ├─ /api/auth/*     GitHub OAuth login / callback / logout / me
                    ├─ /api/admin/*    authenticated CRUD, reorder, uploads
                    └─ /media/:key     streams images from D1 with edge/browser cache headers
              Bindings: DB (D1) only; secrets via `wrangler secret`
```

Key decisions (follow them unless you find a concrete technical reason not to, and then document the deviation):

- **Routing:** `wrangler.jsonc` uses `assets.directory = ./dist/client`, `assets.not_found_handling = "single-page-application"`, and `assets.run_worker_first = ["/api/*", "/media/*"]` so the Worker runs only for API and media requests. Page views never consume Worker invocations (free tier is 100k Worker requests/day; static asset requests are free and unlimited).
- **Build tooling:** `@cloudflare/vite-plugin` so `npm run dev` runs the React app and the Worker together with local D1/R2 simulation. Verify the current plugin and Wrangler docs before configuring; APIs move quickly. Use the latest stable Wrangler 4.x.
- **ORM and migrations:** Drizzle ORM (D1 dialect) for typed queries; `drizzle-kit generate` to create SQL migrations in `/migrations`; apply them with `wrangler d1 migrations apply`. Migrations are the only way the schema changes.
- **API typing:** Hono RPC (`hc<AppType>`) so the React client gets end-to-end types. Validation via `@hono/zod-validator`. Zod schemas live in `src/shared` and are used by both sides.
- **Client data layer:** TanStack Query. Public site fetches a single bootstrap payload; admin uses per-resource queries and mutations with optimistic updates for reordering.
- **Auth:** own minimal GitHub OAuth (authorisation code flow with `state` and PKCE) implemented with `arctic` or plain `fetch`; server-side sessions in D1; `HttpOnly; Secure; SameSite=Lax` cookie holding a random opaque token (store only its SHA-256 hash). No JWT-in-localStorage.
- **Images (D1-only storage):** uploaded through the Worker and stored as bytes in a dedicated `media_blobs` table in D1, served from `/media/:key`. Stored URLs in content tables are relative (`/media/...`) or existing static paths (`/post_img.webp`), so both coexist. The platform limits that shape this design (verified against Cloudflare's D1 limits page): maximum 2 MB per row/BLOB/string, 500 MB per database on the free plan, 100 KB per SQL statement, 100 bound parameters, and the free Worker CPU budget per request is small. Therefore:
  - **Images are optimised in the browser before upload** (admin UI): resize so the longest edge is ≤ 1600 px (hero/portrait may use ≤ 2000 px), re-encode to WebP (quality ≈ 0.82) via canvas, target ≤ 400 KB. SVG and already-small images are passed through.
  - **Hard server cap: 1.5 MB per file** (stay clear of the 2 MB row limit); reject larger with a helpful message telling the user to compress.
  - **Soft total quota: 300 MB** of media in D1 (the DB limit is 500 MB and the content tables are tiny). Show usage on the dashboard, warn at 80 %, block uploads at 100 %.
  - **Keep blobs out of hot paths:** metadata lives in `media`; bytes live in `media_blobs` (1:1, same id). Content/list/bootstrap queries must never select blob columns.
  - **Cache hard.** Use content-hash keys so a URL's bytes never change, respond with `Cache-Control: public, max-age=31536000, immutable`, and wrap the lookup with the Cache API (`caches.default`) so D1 is read at most once per edge location per image.
  - **Storage format:** first test binding `Uint8Array`/`ArrayBuffer` as a BLOB and reading it back; D1 may return BLOBs as number arrays, which is CPU-expensive for large files. Benchmark that against base64 `TEXT` storage (about 33 % larger, decoded with `atob`) with a ~300 KB image under `wrangler dev`, choose the cheaper option, and record the benchmark and decision in an ADR. If Drizzle makes BLOB handling awkward, use raw prepared statements for this table only.

### Target repository layout (single package, separate tsconfigs)

```
/
├─ wrangler.jsonc
├─ vite.config.ts
├─ drizzle.config.ts
├─ package.json
├─ migrations/                 # generated SQL (committed)
├─ scripts/                    # seed generation, test-session helper, etc.
├─ e2e/                        # Playwright tests + visual baselines
├─ public/                     # unchanged static assets
└─ src/
   ├─ shared/                  # Zod schemas, DTO types, constants (imported by client AND worker)
   ├─ worker/
   │  ├─ index.ts              # exports Hono app (default export for Workers)
   │  ├─ app.ts                # app composition, middleware, route mounting, AppType export
   │  ├─ env.ts                # typed Bindings/Variables
   │  ├─ db/
   │  │  ├─ schema.ts
   │  │  └─ client.ts
   │  ├─ middleware/           # auth, csrf, security headers, rate limit, error handler
   │  ├─ routes/
   │  │  ├─ public.ts
   │  │  ├─ auth.ts
   │  │  ├─ media.ts
   │  │  └─ admin/            # one file per resource
   │  └─ services/             # business logic (slugs, ordering, uploads), no HTTP concerns
   └─ client/
      ├─ main.tsx  App.tsx
      ├─ lib/                  # api client (hc), query client, utils
      ├─ hooks/                # useBootstrap(), etc.
      ├─ components/           # EXISTING public components, moved, visually untouched
      ├─ layouts/              # RootLayout (public)
      ├─ pages/                # EXISTING public pages
      ├─ styles/globals.css    # EXISTING, untouched
      └─ admin/
         ├─ AdminApp.tsx       # lazy-loaded route tree for /admin/*
         ├─ admin.css          # scoped under .admin-root
         ├─ components/        # DataTable, FormField, ImagePicker, SortableList, Toast, ConfirmDialog…
         └─ pages/             # Dashboard, Settings, Pages copy, Projects, Services, Store, Blog, CV, Media
```

Add path aliases (`@/…`, `@shared/…`), ESLint (typescript-eslint, react-hooks) and Prettier. Remove dead code only when you have proven it is unused (e.g. `@fontsource/inter` if truly unreferenced).

---

## 2. Phased plan

Complete phases in order. At the end of each phase, run the stated gate; do not proceed if it fails.

### Phase 1 — Audit and safety net (before touching anything)

1. Read `PROJECT_REFERENCE.md`, then verify it against the actual source (it may drift). Note discrepancies.
2. The git tree is mid-migration from Astro. Create branch `chore/stabilise-react-migration`, review `git status`, commit the current working state as-is (`chore: snapshot React migration`), confirm `npm ci && npm run build` passes, then branch `feat/cms` from it.
3. **Visual baseline.** Install Playwright (Chromium). Build and serve the current app (`vite preview`). For every public route (`/`, `/projects`, `/projects/demo-project-1`, `/services`, `/store`, `/blog`, `/blog/demo-post-1`, `/cv`, an unknown path for 404) capture full-page screenshots at 390×844, 820×1180 and 1440×900. Disable animations for capture determinism (emulate `prefers-reduced-motion`, wait for network idle, wait for fonts, scroll through the page once to trigger reveals, and stub `Date` so the footer year is stable). Save baselines under `e2e/baselines/` and commit them.
4. Write `e2e/visual.spec.ts` that compares against these baselines with a very small tolerance (`maxDiffPixelRatio` ≤ 0.002). This test is the **gate for every later phase that touches the client**.
5. Record a short behavioural checklist (navbar active pill moves, mobile menu opens/closes, route change scrolls to top, Lenis scrolling active, Reveal animations fire, hover lift on cards) as an additional Playwright test where feasible, otherwise as a manual checklist in the final report.

**Gate:** baselines committed, visual test passes against the untouched app.

### Phase 2 — Restructure without changing behaviour

1. Move the existing code into the target layout (`src/client/...`), preserving file contents except import paths. Keep `globals.css` byte-identical.
2. Introduce the aliases, ESLint and Prettier. Fix lint errors without altering rendered output.
3. Add `src/shared` and `src/worker` skeletons (empty but compiling). Set up project references: `tsconfig.client.json`, `tsconfig.worker.json`, `tsconfig.shared.json`, root `tsconfig.json`.

**Gate:** `npm run build`, lint, typecheck and the visual test all pass.

### Phase 3 — Worker and Hono foundation

1. Install `hono`, `zod`, `@hono/zod-validator`, `drizzle-orm`, `drizzle-kit`, `@cloudflare/vite-plugin`, `wrangler`, `@cloudflare/workers-types` (or generated types via `wrangler types`), `@tanstack/react-query`, `@dnd-kit/*`.
2. Write `wrangler.jsonc` (name `shahriar-tamjid-portfolio`, current `compatibility_date`, `nodejs_compat` only if needed, assets config from §1, D1 binding `DB`, `observability.enabled = true`; no R2 binding). Leave `database_id` as a placeholder for local work; local dev must work without any Cloudflare account access.
3. Implement `src/worker/app.ts` with: global error handler returning consistent JSON errors, request logging, `secureHeaders`, `GET /api/health`, and a `notFound` handler for `/api/*` that returns JSON 404 (never the SPA HTML).
4. Export `AppType` for the RPC client.
5. Create `.dev.vars.example` listing every secret/variable (see §4) and gitignore the real `.dev.vars`.

**Gate:** `npm run dev` serves the SPA and `/api/health`; `wrangler deploy --dry-run` succeeds.

### Phase 4 — Data model, migrations, seed

Design the schema in `src/worker/db/schema.ts`. Required entities (add columns you judge necessary, keep it normalised and boring):

| Table | Purpose | Notes |
|---|---|---|
| `site_settings` | Singleton row: name, first_name, role, tagline, bio, email, availability_status (the "Available for work" pill), hero_image, navbar_image, meta_title, meta_description | Replaces `site` in `site.ts` |
| `socials` | platform, label, url, position, visible | GitHub, LinkedIn, X, Instagram, extensible |
| `nav_items` | label, path, position, visible | Paths constrained to known routes |
| `page_copy` | key (unique), value | Every hardcoded page string: eyebrows, headings, intros, CTA labels, "Projects Header" group headings, home section labels, 404 text, "Research Works" button label + URL, etc. Keys namespaced (`home.projects.heading`). **Defaults must equal today's strings exactly.** |
| `tech_logos` | name, image_url, position | Home page logo strip |
| `projects` | slug (unique), title, description, image, badge, details (JSON string[]), stack (JSON string[]), live_url, status (`draft`/`published`), position, timestamps | |
| `services` | title, description, badge, icon, position, status | |
| `store_items` | slug (unique), title, description, price, old_price, image, badge, affiliate_url, position, status | Validate `affiliate_url` as http(s) |
| `blog_posts` | slug (unique), title, description, published_on (ISO date), image, tag, badge, content (JSON string[] paragraphs), status, position, timestamps | Rendered date format must remain identical to today (`Sep 10 2022` style) |
| `cv_education`, `cv_experience`, `cv_certifications`, `cv_skills` | Everything currently hardcoded in `CvPage.tsx` | Experience has role, company, location, start, end (null = "Present"), description. Preserve current rendered wording ("From 2025 to Present at …") |
| `media` | id, key (unique, content-hash based), filename, mime, size_bytes, width, height, alt, created_at | Media library metadata only; never contains bytes |
| `media_blobs` | media_id (PK, FK → media, cascade delete), data | The image bytes (BLOB or base64 TEXT per the Phase 7 benchmark). Only ever read by `GET /media/:key` |
| `sessions` | id, token_hash (unique), github_id, github_login, avatar_url, expires_at, created_at | |
| `audit_log` | id, action, entity, entity_id, github_id, created_at | Light-weight: who changed what, when |

Rules: ordering uses an integer `position`; `updated_at` maintained in the service layer; foreign keys and indexes where useful (`status, position`, slugs).

Then:

1. `drizzle-kit generate` → commit SQL into `/migrations`.
2. Write `scripts/seed.ts` that produces `migrations`-independent seed SQL (or a `wrangler d1 execute --file`) from **the exact current content**: `site.ts`, the Home tech-logo array, the hardcoded strings from every page, and the CV data in `CvPage.tsx`. Seeding must be idempotent (upsert by slug/key). Static asset image paths stay as they are; do not upload the existing public images to R2.
3. Add npm scripts: `db:generate`, `db:migrate:local`, `db:migrate:remote`, `db:seed:local`, `db:seed:remote`, `db:reset:local`.

**Gate:** fresh local DB → migrate → seed → row counts match the source data (write a test that asserts this).

### Phase 5 — Public API and wiring the frontend (highest-risk phase)

1. `GET /api/public/bootstrap` returns everything the public site needs in one response: settings, socials, nav, page copy, tech logos, **published** projects/services/store items/blog posts ordered by `position`, and CV. Zod-typed response in `src/shared`. Response headers: `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=300` plus an ETag.
2. Create `useBootstrap()` (TanStack Query, `staleTime` of a few minutes, `retry` sensible). Replace every import of `src/data/site.ts` and every hardcoded string/array in pages with values from the hook. Keep the same component tree and class names. Use `page_copy` lookups through a typed helper `copy("home.projects.heading")` with the compiled-in default as fallback, so a missing key never breaks the UI.
3. **No layout shift, no flash.** Until data arrives, render a full-viewport `bg-zinc-900` shell identical to the page background (no spinner design changes). Prefetch bootstrap as early as possible (kick off the fetch in `main.tsx` before React mounts). If the API fails, show the existing 404/error style rather than a blank page.
4. Keep `site.ts` temporarily as the typed default/fallback only if it helps; remove it from the runtime path by the end of this phase and delete it once nothing imports it.
5. Admin-only fields never leak: public endpoints exclude drafts and internal columns.
6. Do **not** alter any component markup or class names to "tidy up". If a refactor would change the DOM in a way that could alter rendering, don't do it.

**Gate:** the Phase 1 visual test passes with seeded data (tolerance unchanged) at all three viewports for every route; behavioural checklist passes; no console errors.

### Phase 6 — Authentication (GitHub OAuth, single admin)

1. Endpoints: `GET /api/auth/github/login` (sets short-lived signed `state` + PKCE verifier cookie, redirects to GitHub), `GET /api/auth/github/callback` (verifies state, exchanges code, fetches `/user`, compares `id` with `ADMIN_GITHUB_ID`, creates session, redirects to `/admin`), `POST /api/auth/logout`, `GET /api/auth/me`.
2. Reject non-allowlisted GitHub accounts with a friendly `/admin/login?error=not_authorised` and log the attempt. Request only the `read:user` scope.
3. Sessions: 7-day sliding expiry, token 32 random bytes (base64url), hash stored, cookie `__Host-` prefixed in production (requires `Secure`, `Path=/`, no `Domain`).
4. Middleware: `requireAdmin` on `/api/admin/*`; CSRF defence via Hono `csrf` (Origin check) on all non-GET admin and auth requests, in addition to `SameSite=Lax`.
5. Rate-limit the login/callback endpoints (a simple D1- or in-memory-per-isolate limiter is acceptable; be honest about its limits in the README).
6. Security headers on admin pages and API: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, a sensible CSP for `/admin` (self + Google Fonts for Inter/Material Symbols, which `index.html` already uses; do not break existing public fonts).
7. `/admin` HTML must carry `noindex` (add a `<meta name="robots">` set dynamically on the admin route plus `X-Robots-Tag` is not possible for static assets, so also add `Disallow: /admin` to `robots.txt`; this must not change any other line of `robots.txt`).

**Gate:** Vitest + `@cloudflare/vitest-pool-workers` tests cover: unauthenticated admin → 401; wrong GitHub ID → rejected; valid session → 200; expired session → 401; CSRF origin mismatch → 403; logout invalidates the session.

### Phase 7 — Admin API

For each content resource implement under `/api/admin/<resource>`: list, get, create, update, delete, reorder (`PUT /reorder` with ordered IDs), and status toggle where relevant. Singleton resources (settings, page copy) use get/update. Requirements:

- Zod validation, with clear field-level error responses (`{ error, fields }`).
- Slug service: generate from title, enforce uniqueness, suffix on collision; slugs are editable but changing one warns in the UI.
- Deleting an item never leaves holes in `position`; reorder is transactional (use D1 `batch`).
- **Uploads (D1-only, see §1 for the sizing rules):** `POST /api/admin/media` accepts multipart. Allow `image/jpeg`, `image/png`, `image/webp`, `image/avif`, `image/gif`, `image/svg+xml`; **maximum 1.5 MB** per file. Verify the real type by magic bytes, not just the client's header. Compute a SHA-256 of the bytes; if identical content already exists, return the existing record (deduplication). Key format: `<first 16 hex of hash>-<sanitised-name>`. Insert `media` and `media_blobs` in one `db.batch()`. Enforce the 300 MB soft quota. `GET /api/admin/media` lists metadata only; `DELETE` removes both rows and **refuses with the list of references** if the image is in use anywhere (search all image columns).
- `GET /media/:key` looks up the bytes by key (Cache API first, D1 second), responds with `Cache-Control: public, max-age=31536000, immutable`, correct `Content-Type`, `X-Content-Type-Options: nosniff`, an ETag equal to the content hash, and for SVG additionally `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox` so uploaded SVGs cannot execute script. Support `If-None-Match` (return 304 without touching the blob). Keep CPU work minimal (this runs under the free Worker CPU budget); never transform images server-side.
- Every mutation writes an `audit_log` row.
- After any content mutation, purge the cached bootstrap response (Cache API `caches.default.delete`) so edits appear immediately; document the fallback of ≤60 s staleness if purge is not possible.

**Gate:** API tests for each resource (happy path, validation failure, reorder, delete-in-use media refusal, upload type spoofing rejected, oversize rejected).

### Phase 8 — Admin CMS UI

The admin must feel like the **same product** as the portfolio, not a bolt-on.

Design rules:
- Reuse the existing design language: dark zinc base, teal-400 accent, Inter, Material Symbols Rounded, rounded surfaces like `.card-surface`, existing `.btn`, `.btn-primary`, `.btn-outline`, `.btn-secondary`, `.label`, `.text-field`, the gradient headline style for page titles, and the same Reveal-style entrance motion (subtle). Do **not** edit existing rules in `globals.css`; add new classes in `admin.css`, all scoped under `.admin-root`, so nothing can leak into the public site.
- Admin routes render **outside** `RootLayout` (no public navbar/footer, no Lenis). Lazy-load the whole admin tree with `React.lazy` so the public bundle size is unaffected (verify by comparing the public entry chunk size before/after; report it).
- Fully responsive; usable on a phone. Keyboard accessible, visible focus states, labelled inputs, `aria-live` toasts.
- No public link to `/admin` anywhere in the public UI.

Screens and behaviour:
1. **Login** (`/admin/login`): branded card, "Continue with GitHub" button, friendly error states.
2. **Shell:** sidebar (collapsible on mobile) with Dashboard, Site settings, Page copy, Projects, Services, Store, Blog, CV, Media, plus user avatar/login and Log out. "View site" link opens the public site in a new tab.
3. **Dashboard:** counts per content type, drafts awaiting publishing, last 10 audit entries, media storage used against the 300 MB quota (sum of `media.size_bytes`, with a progress bar), quick actions.
4. **Collections (Projects, Services, Store, Blog):** table/list with search, status filter, drag-and-drop reordering (`@dnd-kit`, keyboard-accessible), draft/published toggle, duplicate, delete with confirm dialog. Edit pages: form with field-level validation, **repeatable list editors** for `details` and `stack`, paragraph editor for blog `content` (one textarea per paragraph, add/remove/reorder paragraphs), slug field with auto-generate, image picker (choose from media library or upload inline with preview and alt text), unsaved-changes guard, Save and Save-and-publish.
5. **Site settings:** identity, bio, hero/navbar image pickers, socials editor (add/remove/reorder), nav items editor, tech-logo strip editor, SEO meta fields.
6. **Page copy:** grouped by page, each key shown with its default and current value and a "reset to default" action.
7. **CV:** four sections (education, experience, certifications, skills), each reorderable with inline add/edit/delete.
8. **Media library:** grid, upload via button and drag-and-drop with progress, copy URL, edit alt text, delete (with in-use protection message), usage indicator. Include the **client-side image optimiser** from §1 (canvas resize + WebP re-encode, SVG pass-through) with a before/after size readout and a "keep original" toggle that is disabled when the original exceeds 1.5 MB. The same optimiser is used by every inline image picker.
9. **Preview:** an "Open in site" link per item. A live in-admin preview is optional; do not build it if it would require touching public components.
10. Optimistic updates for reorder/toggle with rollback on error; toasts for every outcome; skeleton loaders in admin only.
11. Handle expired sessions gracefully: on 401, redirect to login and return to the previous admin URL after login.

**Gate:** Playwright admin E2E (see Phase 9) passes; the public visual test still passes (the admin must not affect the public bundle or styles).

### Phase 9 — Testing

1. **Unit/API:** Vitest with the Workers pool; in-memory/local D1 with migrations applied in a setup file. Include tests for dedupe by hash, the 1.5 MB cap, the quota block, and that list/bootstrap queries never select blob columns. Target meaningful coverage of services and routes rather than a vanity percentage; report what is covered.
2. **E2E (Playwright):** start the real dev server against a local D1 seeded from `scripts/seed`. Authenticate through a **test-only helper script** (`scripts/create-test-session.ts`) that inserts a session row into the *local* database and prints a cookie, which the Playwright fixture injects. **Never ship a bypass route or flag in the Worker code.** Scenarios: edit site tagline → appears on public home; create a draft project → absent from public; publish → present, with working detail page; reorder projects → order changes on public pages; upload image → select → appears on a blog post; delete in-use image → refused; edit page copy → heading changes; log out → admin inaccessible; non-admin cannot call admin APIs.
3. **Visual regression:** the Phase 1 suite, unchanged, as the final guard. If any diff appears, fix the code, never update baselines, unless a diff is caused by intentionally edited seed data (there should be none).
4. **Accessibility smoke:** axe-core on the login page and two admin screens; fix serious/critical violations.
5. **CI:** add `.github/workflows/ci.yml` running install, lint, typecheck, unit/API tests, build and the Playwright suite on pull requests. Do not include deployment secrets in CI at this stage.

**Gate:** everything green locally from a clean clone (`npm ci` → full test run).

### Phase 10 — Cloudflare provisioning and deployment

Check what is already done with `npx wrangler whoami` before asking for anything.

**HUMAN CHECKPOINT A (authentication).** If `wrangler whoami` shows you are not logged in, instruct the user to run `npx wrangler login` in their terminal (or provide `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as environment variables). Never ask for the token to be pasted into chat or written to a file in the repo. Wait for confirmation.

Then, yourself:

1. `npx wrangler d1 create portfolio-db` → write the returned `database_id` into `wrangler.jsonc`.
2. No R2 bucket is created in this project; do not run any `wrangler r2` command and do not ask the user to enable R2 (there is no Checkpoint B).
3. Apply migrations remotely: `wrangler d1 migrations apply portfolio-db --remote`, then seed remotely.
4. Deploy once to obtain the live URL: `npm run build && npx wrangler deploy`. Record the `*.workers.dev` URL.

**HUMAN CHECKPOINT C (GitHub OAuth app + secrets).** Give the user exact values for a **production** GitHub OAuth App: Homepage URL = live URL, Authorization callback URL = `<live URL>/api/auth/github/callback`. Ask for: the Client ID (not secret) and the user's numeric GitHub user ID (explain how to find it: `https://api.github.com/users/<username>` → `id`). The Client Secret must be entered by the user directly in their terminal via the commands below, not pasted into chat.

Required secrets/vars (document in README):
- `GITHUB_CLIENT_ID` (var), `GITHUB_CLIENT_SECRET` (secret), `ADMIN_GITHUB_ID` (var), `SESSION_SECRET` or equivalent signing secret (secret; generate with `openssl rand -base64 32`), `PUBLIC_ORIGIN` (var, the live origin).

Provide the user these commands to run themselves for secrets:
```
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
```

5. Redeploy, then run a **post-deploy smoke test script** (`scripts/smoke.ts`) against the live URL: `/api/health` ok; `/api/public/bootstrap` valid against the Zod schema; `/` and `/cv` return 200 HTML; `/api/admin/projects` returns 401 unauthenticated; `/admin` serves the SPA; response headers include the security headers.
6. **HUMAN CHECKPOINT D (real login test).** Ask the user to open `<live URL>/admin`, sign in with GitHub, edit one field, and confirm it appears on the public site. You cannot do this step yourself; do not fake it.
7. Add npm scripts: `deploy` (build + migrate remote + wrangler deploy) and `deploy:preview` if useful. Optionally describe (do not enable without the user's consent) Workers Builds Git integration for auto-deploy on push to `main`.

### Phase 11 — Documentation and handover

1. Rewrite `README.md` (replace the stale Astro-era content): overview, architecture diagram, local setup, scripts, environment variables, how to add a new content type end-to-end, deployment, backup/restore (`wrangler d1 export` command; note that exports include image data and can be large, and that D1 Time Travel on the free plan covers 7 days), troubleshooting, free-tier limits and what happens if they are exceeded.
2. Update `PROJECT_REFERENCE.md` to the new reality (structure, routes, API surface, schema, auth flow, scripts). Keep its format.
3. Add `docs/ADR/` with short architecture decision records: Workers Static Assets over Pages, D1 + Drizzle, session-cookie auth over JWT, image storage in D1 (with the BLOB vs base64 benchmark and the migration path to R2 should a card ever be added), bootstrap payload strategy.
4. Add a `scripts/backup.sh` that exports D1 to a dated `.sql` file.

---

## 3. Definition of done

- [ ] Public site is visually and behaviourally identical (visual regression + behavioural checks pass).
- [ ] Every piece of text and every image on the public site is editable from `/admin`, including previously hardcoded strings, CV, tech logos, socials and navigation labels.
- [ ] Only the allow-listed GitHub account can access admin APIs; verified by tests and a live test.
- [ ] Uploads are optimised client-side, validated, stored in D1 within the stated caps, served safely with immutable caching, and protected against deletion while in use.
- [ ] Admin UI inherits the portfolio theme, is responsive and accessible, and is code-split from the public bundle.
- [ ] Clean clone → `npm ci` → lint, typecheck, tests, build all pass.
- [ ] Live on `*.workers.dev`, smoke test green, user-confirmed login and edit.
- [ ] No secrets in git history (`git log -p | grep` style check for tokens, and `.gitignore` verified).
- [ ] Docs updated.

## 4. Environment variable reference

| Name | Type | Where | Purpose |
|---|---|---|---|
| `GITHUB_CLIENT_ID` | var | `wrangler.jsonc` / `.dev.vars` | OAuth app ID |
| `GITHUB_CLIENT_SECRET` | secret | `wrangler secret` / `.dev.vars` | OAuth app secret |
| `ADMIN_GITHUB_ID` | var | same | Numeric ID of the only permitted admin |
| `SESSION_SECRET` | secret | same | Signs the OAuth state cookie |
| `PUBLIC_ORIGIN` | var | same | e.g. `http://localhost:5173` locally, live URL in production |

Local development needs its own **development** GitHub OAuth App (callback `http://localhost:5173/api/auth/github/callback`). If the user has not created it yet, build everything else first and use the test-session helper for local admin work; raise **HUMAN CHECKPOINT E** only when you need to demonstrate the real local login.

## 5. Working style

- Start by posting a short plan with a task list; update it as you go.
- Prefer small, reviewable commits (Conventional Commits).
- When a decision is ambiguous, choose the option that is most maintainable and cheapest on the free tier, note it in an ADR, and continue.
- If you discover that something in this document is wrong or outdated (Cloudflare tooling changes often), verify against official Cloudflare, Hono and Drizzle documentation, adapt, and record the deviation in the final report.
- Finish with a concise report: what was built, test results, bundle-size comparison for the public entry chunk, visual-diff result, deviations from this document, remaining risks, and the live URL.
