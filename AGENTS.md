# AGENTS.md

Working guide for AI coding agents in this repository.

This is a small project with one agent file. Read this file before any change.

---

## Project overview

**Shahriar Tamjid — Portfolio + private CMS**

- Public site: React 19 single-page app. All content comes from one payload at `GET /api/public/bootstrap`.
- Private CMS at `/admin`: GitHub sign-in for one allow-listed numeric GitHub account. Edits every text, image, list and CV entry in place.
- Backend: one Cloudflare Worker (Hono 5) with D1 (SQLite) and Drizzle ORM. Free tier only.
- Live URL: `https://shahriar-tamjid-portfolio.shahriartamjid.workers.dev`
- Default branch: `main`
- Repo: `shahriar-tamjid/shahriar-tamjid-portfolio` (private)

The public design system (`src/client/styles/globals.css`) is frozen. The public site must stay visually identical to the original portfolio. Visual regression tests enforce this.

---

## Commands

Run commands from the repo root. On Windows, use Git Bash (not cmd or PowerShell).

### Setup

```bash
npm ci
npx playwright install chromium
cp .dev.vars.example .dev.vars   # fill in values (see Environment)
npm run db:reset:local           # create local D1, apply migrations, seed
```

### Everyday commands

| Task                                          | Command                                            |
| --------------------------------------------- | -------------------------------------------------- |
| Dev server (site + API + `/admin`, port 5173) | `npm run dev`                                      |
| Lint                                          | `npm run lint`                                     |
| Typecheck (client + worker)                   | `npm run typecheck`                                |
| Unit and API tests (Vitest, 45 tests)         | `npm run test:unit`                                |
| Build                                         | `npm run build`                                    |
| Preview built Worker (port 4173)              | `npm run preview`                                  |
| All Playwright tests                          | `npx playwright test`                              |
| Visual regression only                        | `npm run test:visual`                              |
| Update visual baselines (your platform)       | `npx playwright test visual --update-snapshots`    |
| One Playwright spec                           | `npx playwright test e2e/admin.spec.ts`            |
| One Playwright test                           | `npx playwright test -g "test name"`               |
| Format                                        | `npm run format`                                   |
| New migration from schema                     | `npm run db:generate`                              |
| Seed local / remote DB                        | `npm run db:seed:local` / `npm run db:seed:remote` |
| Deploy (build + remote migrate + deploy)      | `npm run deploy`                                   |
| Post-deploy smoke test                        | `npm run smoke -- <base-url>`                      |
| Local admin session (local D1 only)           | `npx tsx scripts/create-test-session.ts`           |
| Backup remote D1                              | `./scripts/backup.sh`                              |

### Checks before you report a change as done

Run the smallest set that covers the change:

- Code change: `npm run lint && npm run typecheck && npm run test:unit`
- Worker or API change: also run the Playwright suite (`npm run build` then `npx playwright test`)
- Public UI change: run `npm run test:visual` and check the diff
- CSS or markup change on the public site: expect visual tests to fail unless the change is intended and approved

The `playwright.config.ts` web server starts `npm run preview` on `http://127.0.0.1:4173`. The tests need a built Worker (`npm run build`) and a seeded local D1 (`npm run db:reset:local`).

---

## Tech stack (exact versions)

- **UI:** React 19.1, React Router 7.8 (`BrowserRouter`), TanStack Query 5, Zod 4, `@dnd-kit` (core/sortable/utilities), Motion 12, Lenis
- **Worker:** Hono 5, `@hono/zod-validator`, Hono `secureHeaders`, Drizzle ORM 0.45, `drizzle-kit`, Cloudflare Workers Static Assets, D1, Cache API, Web Crypto (HMAC + SHA-256)
- **Build:** Vite 7, `@cloudflare/vite-plugin@1.72.3` (pinned; v2 changes config format), TypeScript 5.8 (strict), Tailwind v4, ESLint 10 (flat), Prettier, Vitest 5 + `@cloudflare/vitest-plugin@1.13.0`, Playwright + `@axe-core/playwright`, wrangler 4, tsx
- **TypeScript projects:** `tsconfig.json` (solution refs) → `tsconfig.client.json` (DOM, alias `@/*` → `src/client`, `@shared/*` → `src/shared`) and `tsconfig.worker.json` (workers-types, alias `@shared/*`)

---

## Project structure

```text
src/
├── client/                  # React SPA
│   ├── admin/               # lazy-loaded CMS (/admin)
│   │   ├── AdminApp.tsx     # routes, auth guard, shell, sidebar, noindex
│   │   ├── admin.css        # all admin styles, every rule under .admin-root
│   │   ├── components/      # ui.tsx, FormKit.tsx, CollectionList.tsx, SortableList.tsx, ImagePicker.tsx, UploadPanel.tsx
│   │   ├── lib/             # adminApi.ts (fetch helpers), optimise.ts (canvas resize + WebP)
│   │   └── pages/           # Login, Dashboard, Settings, Copy, Projects, Services, Store, Blog, Cv, Media
│   ├── components/          # Navbar, Footer, ProjectCard, Reveal
│   ├── hooks/useBootstrap.ts
│   ├── layouts/RootLayout.tsx
│   ├── lib/                 # api.ts (apiFetch, ApiRequestError, fetchBootstrap), queryClient.ts
│   ├── pages/               # public pages
│   ├── styles/globals.css   # public design system — DO NOT EDIT
│   ├── App.tsx              # routes; /admin/* lazy, outside RootLayout
│   └── main.tsx             # prefetch bootstrap (skipped on /admin)
├── shared/
│   ├── schemas.ts           # DTO types, bootstrapSchema, input Zod schemas, media constants
│   └── copy-defaults.ts     # 63 page-copy defaults, page copy groups, helpers
└── worker/
    ├── index.ts             # Worker export
    ├── app.ts               # createApp(): security headers, logging, routes, JSON errors
    ├── env.ts               # Env bindings, AdminUser, AppEnv
    ├── db/                  # schema.ts (Drizzle tables), client.ts
    ├── middleware/          # auth.ts (requireAdmin, sessionCookieName), csrf.ts, rateLimit.ts, validate.ts
    ├── routes/              # public.ts, auth.ts, media.ts, adminHtml.ts, admin/index.ts
    └── services/            # content.ts, cache.ts, session.ts, audit.ts, slug.ts, media.ts
migrations/                  # Drizzle SQL migrations
scripts/                     # seed-data.ts, seed-sql.ts, seed.ts, create-test-session.ts, smoke.ts, backup.sh
test/                        # Vitest: setup.ts, helpers.ts, seed/public/auth/admin/media tests
e2e/                         # helpers.ts, visual.spec.ts, behaviour.spec.ts, admin.spec.ts, a11y.spec.ts
e2e/baselines/<platform>/    # visual baselines: win32 (local Windows), linux (CI)
docs/ADR/                    # architecture decision records 0001–0006
.github/workflows/           # ci.yml, update-baselines.yml
wrangler.jsonc, vite.config.ts, vitest.config.ts, playwright.config.ts, drizzle.config.ts, eslint.config.js
```

Read `PROJECT_REFERENCE.md` for the full current-state reference (routes, API surface, DB schema, auth flow). Read `README.md` for setup, deployment, backup and troubleshooting.

---

## Architecture rules

- **One Worker.** The Worker serves the API, `/media`, the admin HTML shell and static assets. Do not add a second service, a Pages project or an extra deploy target.
- **Free tier only.** Do not add paid Cloudflare products (for example R2 or paid KV). D1 storage is base64 TEXT with a 1.5 MB file cap (`MEDIA_MAX_BYTES = 1_500_000`). See `docs/ADR/0004-image-storage-in-d1.md`.
- **One bootstrap payload.** The public site reads all content from `GET /api/public/bootstrap`. Do not add per-page public endpoints. See ADR 0005.
- **Typed fetch client, not Hono RPC.** The client uses shared DTO types and Zod schemas. Do not import Worker types into the client (see ADR 0006).
- **Admin is lazy.** `/admin/*` is a separate chunk outside `RootLayout`. Keep it out of the public entry bundle.
- **Auth is numeric ID only.** The Worker compares the GitHub numeric `id` with `ADMIN_GITHUB_ID`. Never compare username or email. Never add a bypass or test backdoor in Worker code.
- **Cookie name depends on origin.** `admin_session` for localhost/127.0.0.1 origins, `__Host-admin_session` (Secure, HttpOnly, SameSite=Lax, Path=/) in production. `sessionCookieName()` in `src/worker/middleware/auth.ts` is the source of truth.
- **All admin mutations** run `requireAdmin` + `csrfProtection`, validate with Zod, write `audit_log`, and purge the bootstrap cache when content changes.
- **`src/shared/schemas.ts` is shared.** If you add or change an input field, update the Zod schema there and use it on the server. Client and Worker read the same schema.
- **`wrangler.jsonc` routing:** `run_worker_first` = `/api/*`, `/media/*`, `/admin`, `/admin/*`. Other paths come from the `ASSETS` binding with SPA fallback.

### Routes

- Public SPA: `/`, `/projects`, `/projects/:slug`, `/services`, `/store`, `/blog`, `/blog/:slug`, `/cv`, `*` (404)
- Admin SPA: `/admin/login` (public), `/admin`, `/admin/settings`, `/admin/copy`, `/admin/projects` (+`/new`, `/:id`), `/admin/services`, `/admin/store`, `/admin/blog`, `/admin/cv`, `/admin/media`

### API error shape

Every API error returns JSON: `{ error, message?, fields?, references? }`.

- Validation failure: `400 { error: "validation_failed", fields: { field: [msg] } }`
- CSRF failure: `403 csrf_failed`
- Missing or expired session: `401 unauthorised`
- Wrong account: `403 forbidden`

---

## Code style

Prettier settings: `printWidth: 110`, double quotes, semicolons, trailing comma `es5`, `endOfLine: auto`. Run `npm run format` after edits, or match the style by hand.

TypeScript is strict in both projects. Avoid `any`. Prefer `unknown` plus Zod or type guards. Use the path aliases `@/*` and `@shared/*`.

### Example: Worker route with cache and ETag (`src/worker/routes/public.ts`)

```ts
publicRoutes.get("/bootstrap", async (c) => {
  const cache = caches.default;
  const key = bootstrapCacheKey(c.req.url);

  const cached = await cache.match(key);
  let body: string;
  let etag: string;

  if (cached) {
    body = await cached.text();
    etag = cached.headers.get("etag") ?? `"${(await sha256Hex(body)).slice(0, 16)}"`;
  } else {
    const data = await getBootstrap(c.env.DB);
    body = JSON.stringify(data);
    etag = `"${(await sha256Hex(body)).slice(0, 16)}"`;
    // Await the cache write so a content edit that purges the cache afterwards
    // cannot be overwritten by an older in-flight response.
    await cache.put(key, new Response(body, {/* headers... */}));
  }

  // ...If-None-Match check, then return body with ETag + Cache-Control
});
```

### Example: shared Zod schema (`src/shared/schemas.ts`)

```ts
export const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug is required")
  .max(120, "Slug is too long")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens");

export const pageCopyUpdateSchema = z.object({
  values: z.record(z.string().min(1), z.string().max(2000)),
});
```

### Example: API test (`test/public.test.ts`)

```ts
it("supports ETag revalidation with 304", async () => {
  const first = await request("/api/public/bootstrap");
  const etag = first.headers.get("etag")!;
  const second = await request("/api/public/bootstrap", { headers: { "If-None-Match": etag } });
  expect(second.status).toBe(304);
  expect((await second.text()).length).toBe(0);
});
```

Tests call the Hono app directly with `request(path, init)` from `test/helpers.ts`. They run in the real Workers runtime with a local D1. Tests that insert rows must remove them in a `finally` block.

### Example: Admin form page (`src/client/admin/pages/ProjectsPages.tsx`)

- List pages use `CollectionListPage<T>`.
- Editors use `RecordLoader` + `FormActions` and manage a local `form` state.
- Validate on the server; show field errors from `fieldErrors(error)`.
- Use `ImagePicker` for image fields and `RepeatableList` for string arrays.
- Use `useToast()` for feedback and `useUnsavedChanges(dirty)` to guard navigation.
- Inline `style` is allowed in admin TSX. Never use inline style to change the public site design.

### Styling rules

- **Never edit `src/client/styles/globals.css`.** The public design system is frozen.
- All admin CSS lives in `src/client/admin/admin.css`. Every selector must start with `.admin-root`.
- Public content comes from `useBootstrapData()` or `useCopy()`. Do not hardcode copy that belongs in the CMS.

---

## Testing

### Unit and API tests (Vitest)

- Config: `vitest.config.ts` (Cloudflare vitest plugin, real Workers runtime, local D1).
- `test/setup.ts` applies migrations and the seed once per worker.
- Files: `seed.test.ts`, `public.test.ts`, `auth.test.ts` (stubs `globalThis.fetch` for GitHub), `admin.test.ts` (CRUD, validation, reorder, status, duplicate, audit, purge, CV), `media.test.ts` (upload, spoofed type, oversize, dedupe, quota, delete-in-use, SVG CSP, 304, list never returns blob data).
- There is no `fetchMock` in this version of the plugin. Stub `globalThis.fetch` directly.

### Playwright

- Config: `playwright.config.ts`. Runs against the built preview server on port 4173. `workers: 1`, `retries: 0`.
- Projects: `mobile` (390×844), `tablet` (820×1180), `desktop` (1440×900).
- `admin.spec.ts` and `a11y.spec.ts` run only in `desktop` (ignored in the other projects).
- `visual.spec.ts`: 9 routes per viewport, full-page screenshots, `maxDiffPixelRatio: 0.002`.
- Baselines live in `e2e/baselines/<platform>/<project>/<name>.png`. `win32` is for local Windows, `linux` is for CI (Ubuntu). Font rendering differs between OSes, so do not mix them.
- Admin tests sign in with `scripts/create-test-session.ts`, which inserts a session into local D1 only. It reads `ADMIN_GITHUB_ID` and `PUBLIC_ORIGIN` from the environment, then `.dev.vars`, then `wrangler.jsonc`, and returns the cookie name to match the Worker. Use `addAdminSessionCookie(context, baseUrl, session)` from `e2e/helpers.ts`.
- Admin tests change local D1 and must restore every change.
- Do not use `waitForLoadState("networkidle")` as a hard wait. The helpers wait on real page signals.

### How to change visual baselines

Only change baselines when the public UI change is intended and approved.

1. Local (Windows): `npx playwright test visual --update-snapshots`, then commit `e2e/baselines/win32/...`.
2. CI (Linux): on GitHub, run the Actions workflow **Update visual baselines (Linux)** (`.github/workflows/update-baselines.yml`). Download the `baselines-linux` artifact. Extract it into `e2e/baselines/linux/` and commit.

CI also runs the full suite. A public UI change without updated baselines for both platforms will fail CI.

### CI

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`:

1. `npm ci`
2. Write a minimal `.dev.vars` (`ADMIN_GITHUB_ID=65736523`, `PUBLIC_ORIGIN=http://127.0.0.1:4173`) so E2E uses the local cookie name
3. `npm run db:reset:local`
4. `npm run lint`
5. `npm run typecheck`
6. `npx vitest run`
7. `npm run build`
8. Install Playwright Chromium
9. `npx playwright test`

The current green state: lint and typecheck pass, 45 Vitest tests pass, 50 Playwright tests pass (5 skipped by design).

---

## How to add a new content type (end to end)

Example: a new "testimonials" collection.

1. **Schema:** add a `testimonials` table in `src/worker/db/schema.ts` (include `id`, `status`, `position`, `created_at`, `updated_at`). Run `npm run db:generate` and check the SQL in `migrations/`.
2. **Shared types and validation:** add `PublicTestimonialDTO`, the field on `BootstrapDTO`/`bootstrapSchema`, and `testimonialInputSchema` in `src/shared/schemas.ts`.
3. **Public content:** include published rows ordered by `position` in `getBootstrap` (`src/worker/services/content.ts`).
4. **Seed:** add rows in `scripts/seed-data.ts` and a statement in `scripts/seed-sql.ts`. Run `npm run db:reset:local`.
5. **Admin API:** copy the Projects block in `src/worker/routes/admin/index.ts` (list, get, create, update, status toggle, duplicate, delete, reorder). Add `writeAudit` and `purge` calls.
6. **Admin UI:** add a list page with `CollectionListPage<T>` and an editor with `RecordLoader` + `FormActions` (see `ProjectsPages.tsx`). Add the route and sidebar link in `src/client/admin/AdminApp.tsx`.
7. **Public UI:** read from `useBootstrapData()`. Do not edit existing rules in `globals.css`.
8. **Tests:** add API assertions in `test/admin.test.ts`. Update visual baselines only for the intended change, on both platforms.

---

## Environment and secrets

| Name                   | Kind       | Local                              | Remote                      |
| ---------------------- | ---------- | ---------------------------------- | --------------------------- |
| `DB`                   | D1 binding | local D1 (`.wrangler/state/v3/d1`) | `portfolio-db`              |
| `ASSETS`               | Fetcher    | dist/client                        | uploaded assets             |
| `GITHUB_CLIENT_ID`     | var        | dev OAuth app id                   | production OAuth app id     |
| `GITHUB_CLIENT_SECRET` | secret     | `.dev.vars`                        | `wrangler secret`           |
| `ADMIN_GITHUB_ID`      | var        | `.dev.vars`                        | `65736523`                  |
| `SESSION_SECRET`       | secret     | `.dev.vars`                        | `wrangler secret`           |
| `PUBLIC_ORIGIN`        | var        | `http://localhost:5173`            | live URL, no trailing slash |

- `.dev.vars` is gitignored. **Never commit it, print it, or paste its values into chat or code.** Use `.dev.vars.example` for new keys.
- Local `/admin` sign-in needs a separate **development** GitHub OAuth App with callback `http://localhost:5173/api/auth/github/callback`.
- `wrangler deploy` uploads the config from the last `npm run build` (`dist/server`). Rebuild after you change `wrangler.jsonc`.

---

## Git workflow

- Work on `main`, or on a short-lived branch merged by pull request. Do not rewrite shared history without a clear reason and a backup.
- **The owner is the only contributor.** Every commit must use the author and committer `Shahriar Tamjid <65736523+shahriar-tamjid@users.noreply.github.com>`. Set it locally if it is not set:

  ```bash
  git config user.name "Shahriar Tamjid"
  git config user.email "65736523+shahriar-tamjid@users.noreply.github.com"
  ```

- **Never add AI co-author trailers or "Generated with" lines** to commit messages.
- Commit messages use Conventional Commits style, for example:
  - `feat: add testimonials collection`
  - `fix(ci): make E2E tests portable to Linux runners`
  - `test: add Linux visual baselines for CI`
  - `docs: update README`
- Stage only the files of your change. Do not commit `dist/`, `.wrangler/`, `.seed/`, `test-results/`, `playwright-report/`, `backups/` or `.dev.vars`.
- Do **not** commit, push, tag, or deploy unless the user asks.
- CI must be green before you report a change as done. If you cannot push, run the same checks locally.

---

## Boundaries

### Always do

- Read `AGENTS.md`, `PROJECT_REFERENCE.md` and the nearby code before you change anything.
- Follow the existing patterns (Hono routes, shared Zod schemas, `CollectionListPage`, `apiFetch`, Drizzle queries).
- Validate every input with Zod on the server.
- Write an audit log row and purge the bootstrap cache on content changes.
- Keep the public site visually unchanged unless the user asks for a visual change.
- Run the smallest check that covers your change.
- Keep changes small and focused on the request.

### Ask first

- Adding a dependency or changing a pinned version (`@cloudflare/vite-plugin` must stay at 1.72.3).
- Changing the database schema or an API contract.
- Changing the public UI, copy defaults or any visual baseline.
- Changing auth, cookies, CSRF, rate limits or `wrangler.jsonc` bindings.
- Deploying, migrating the remote D1, restoring a backup, or rewriting git history.
- Pushing tags or force-pushing any branch.

### Never do

- Commit secrets, `.dev.vars`, API keys or tokens.
- Commit, push, tag, or deploy without an explicit user request.
- Add AI co-author trailers or change the commit identity away from the owner.
- Add a login bypass, backdoor, or test shortcut to Worker code.
- Edit `src/client/styles/globals.css`.
- Add paid services or leave the Cloudflare free tier.
- Delete or change remote D1 data without an explicit request.
- Run `wrangler d1 time-travel restore` or overwrite production data without a backup and approval.
- Use `sudo`.
- Put admin CSS outside `.admin-root`.
- Compare GitHub usernames or emails for admin access instead of the numeric ID.

---

## Known quirks

- `@cloudflare/vite-plugin` is pinned to 1.72.3.
- Vitest uses `@cloudflare/vitest-plugin` (not `@cloudflare/vitest-pool-workers`). No `fetchMock`; stub `globalThis.fetch`.
- Playwright `networkidle` can stall against the local preview Worker. Wait on concrete page signals instead.
- A killed admin E2E run can leave local D1 changed. Run `npm run db:reset:local`.
- The public home shows `availabilityStatus`, `firstName`, `role` and `bio`. `tagline` is stored and editable but not rendered (same as the original site).
- The bootstrap response uses `stale-while-revalidate` for shared caches. The browser fetches with `cache: "no-cache"` so it revalidates with the ETag.
- A secure `__Host-` cookie cannot be added to a browser context on `http://127.0.0.1` with Playwright. That is why local and CI E2E use `PUBLIC_ORIGIN` with a localhost origin and the `admin_session` cookie name.
- Git tags (`v*`) and pushes are manual.
