# ADR 0003 — Server-side session cookie instead of a JWT

- Status: Accepted
- Date: 2026-12-21

## Context

Only one GitHub account may use `/admin`. The login uses GitHub OAuth (authorisation code flow with PKCE and a signed state cookie). After login the Worker must recognise the admin on every API request. Options were a signed JWT in a cookie or an opaque random token stored as a row in D1.

## Decision

Use an **opaque random session token in an HttpOnly cookie, stored hashed in D1**:

- `POST`-free flow: `GET /api/auth/github/login` sets a signed, short-lived (`600 s`) state + PKCE verifier cookie, then redirects to GitHub.
- `GET /api/auth/github/callback` checks the state, exchanges the code, fetches `https://api.github.com/user`, and **compares the numeric GitHub user ID** (`id`) with `ADMIN_GITHUB_ID`. Usernames and emails are never trusted.
- On success a random 32-byte token is created. Only its SHA-256 hash is stored in `sessions` with `github_id`, `github_login`, `avatar_url`, `expires_at` (7 days, sliding, touched at most once per hour).
- Cookie: `admin_session` on localhost/127.0.0.1, `__Host-admin_session` (Secure, Path=/, HttpOnly, SameSite=Lax) on other origins. `PUBLIC_ORIGIN` decides which.
- `requireAdmin` middleware validates the cookie on every `/api/admin/*` request and returns 401/403 with the same JSON error shape.
- Mutations also pass an Origin check (`csrfProtection`): the `Origin` header must match the request origin or `PUBLIC_ORIGIN`.
- Login and callback are rate limited (in-memory, 20 requests per minute per client IP).
- Logout deletes the session row and clears the cookie.

## Why not a JWT

- A JWT cannot be revoked before it expires. A stolen token stays valid; here, logout deletes the row and the token dies at once.
- A JWT would carry the GitHub identity in the browser. With an opaque token the browser holds nothing but a random string.
- Sessions in D1 cost one indexed lookup per admin request; admin traffic is tiny.
- `SESSION_SECRET` (HMAC-SHA256) only signs the short-lived OAuth state cookie.

## Consequences

- The admin UI asks `/api/auth/me` on load; on any 401 it sends the browser to `/admin/login?next=<path>` and returns to that path after login.
- Tests create real session rows through the same service (`createSession`) or through `scripts/create-test-session.ts` for E2E. No bypass route exists in Worker code.
- In-memory rate limiting is per isolate; it slows scripted abuse but is not a global guarantee. Cloudflare's edge rate limiting can be added later if needed.
