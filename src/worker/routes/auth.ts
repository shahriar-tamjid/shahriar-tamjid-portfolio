import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { AppEnv } from "../env";
import type { ApiErrorDTO, MeDTO } from "@shared/schemas";
import {
  createSession,
  deleteSession,
  findValidSession,
  parseCookies,
  pruneExpiredSessions,
  randomToken,
  SESSION_TTL_MS,
  signValue,
  STATE_TTL_SECONDS,
  toBase64Url,
  verifySignedValue,
} from "../services/session";
import { sessionCookieName } from "../middleware/auth";
import { checkRateLimit, rateLimitKey } from "../middleware/rateLimit";

export const authRoutes = new Hono<AppEnv>();

const STATE_COOKIE = "admin_oauth_state";
const GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
const GITHUB_USER_URL = "https://api.github.com/user";

function isLocalOrigin(origin: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

function publicOrigin(c: { env: AppEnv["Bindings"]; req: { url: string } }): string {
  if (c.env.PUBLIC_ORIGIN) return c.env.PUBLIC_ORIGIN.replace(/\/$/, "");
  return new URL(c.req.url).origin;
}

/** Start GitHub OAuth: set a short-lived signed state + PKCE cookie, then redirect. */
authRoutes.get("/github/login", async (c) => {
  if (!checkRateLimit(rateLimitKey("auth-login", c.req.raw), 20, 60_000)) {
    return c.json<ApiErrorDTO>({ error: "rate_limited", message: "Too many attempts. Try again in a minute." }, 429);
  }

  const origin = publicOrigin(c);
  if (!c.env.GITHUB_CLIENT_ID || !c.env.SESSION_SECRET) {
    return c.json<ApiErrorDTO>(
      { error: "not_configured", message: "GitHub sign-in is not configured on this server." },
      503
    );
  }

  const state = randomToken(24);
  const verifier = randomToken(48);
  const challengeBytes = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))
  );
  const challenge = toBase64Url(challengeBytes);

  const payload = btoa(JSON.stringify({ state, verifier, exp: Date.now() + STATE_TTL_SECONDS * 1000 }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  const signed = await signValue(payload, c.env.SESSION_SECRET);

  setCookie(c, STATE_COOKIE, signed, {
    httpOnly: true,
    sameSite: "Lax",
    path: "/api/auth",
    maxAge: STATE_TTL_SECONDS,
    secure: !isLocalOrigin(origin),
  });

  const redirectUri = `${origin}/api/auth/github/callback`;
  const url = new URL(GITHUB_AUTHORIZE_URL);
  url.searchParams.set("client_id", c.env.GITHUB_CLIENT_ID);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("scope", "read:user");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("allow_signup", "false");

  return c.redirect(url.toString(), 302);
});

/** OAuth callback: verify state, exchange code, check numeric GitHub ID, create session. */
authRoutes.get("/github/callback", async (c) => {
  if (!checkRateLimit(rateLimitKey("auth-callback", c.req.raw), 20, 60_000)) {
    return c.json<ApiErrorDTO>({ error: "rate_limited", message: "Too many attempts. Try again in a minute." }, 429);
  }

  const origin = publicOrigin(c);
  const clearStateCookie = () => deleteCookie(c, STATE_COOKIE, { path: "/api/auth" });
  const loginError = (code: string) => {
    clearStateCookie();
    return c.redirect(`${origin}/admin/login?error=${code}`, 302);
  };

  const { code, state, error } = c.req.query();
  if (error || !code || !state) return loginError("oauth_failed");

  const stateCookie = getCookie(c, STATE_COOKIE);
  if (!stateCookie) return loginError("invalid_state");
  const payload = await verifySignedValue(stateCookie, c.env.SESSION_SECRET);
  if (!payload) return loginError("invalid_state");

  let stored: { state?: string; verifier?: string; exp?: number };
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    stored = JSON.parse(json) as { state?: string; verifier?: string; exp?: number };
  } catch {
    return loginError("invalid_state");
  }
  if (!stored.state || stored.state !== state || !stored.verifier || !stored.exp || stored.exp < Date.now()) {
    return loginError("invalid_state");
  }

  // Exchange the authorisation code (PKCE).
  const tokenResponse = await fetch(GITHUB_TOKEN_URL, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: c.env.GITHUB_CLIENT_ID,
      client_secret: c.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${origin}/api/auth/github/callback`,
      code_verifier: stored.verifier,
    }),
  });
  if (!tokenResponse.ok) return loginError("oauth_failed");
  const tokenBody = (await tokenResponse.json().catch(() => null)) as { access_token?: string } | null;
  if (!tokenBody?.access_token) return loginError("oauth_failed");

  // Fetch the GitHub user. Match on the numeric ID only.
  const userResponse = await fetch(GITHUB_USER_URL, {
    headers: {
      Authorization: `Bearer ${tokenBody.access_token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "shahriar-tamjid-portfolio",
    },
  });
  if (!userResponse.ok) return loginError("oauth_failed");
  const user = (await userResponse.json().catch(() => null)) as {
    id?: number;
    login?: string;
    avatar_url?: string;
  } | null;
  if (!user || typeof user.id !== "number" || !user.login) return loginError("oauth_failed");

  const githubId = String(user.id);
  if (githubId !== c.env.ADMIN_GITHUB_ID) {
    console.warn(`[auth] rejected login attempt from github id ${githubId} (${user.login})`);
    return loginError("not_authorised");
  }

  await pruneExpiredSessions(c.env.DB);
  const { token } = await createSession(c.env.DB, {
    githubId,
    githubLogin: user.login,
    avatarUrl: user.avatar_url ?? null,
  });

  const cookieName = sessionCookieName(c.env);
  setCookie(c, cookieName, token, {
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
    secure: cookieName.startsWith("__Host-"),
  });
  clearStateCookie();
  return c.redirect(`${origin}/admin`, 302);
});

/** Log out: delete the session row and clear the cookie. */
authRoutes.post("/logout", async (c) => {
  const cookies = parseCookies(c.req.header("cookie"));
  const token = cookies[sessionCookieName(c.env)];
  if (token) {
    await deleteSession(c.env.DB, token);
  }
  const cookieName = sessionCookieName(c.env);
  deleteCookie(c, cookieName, { path: "/", secure: cookieName.startsWith("__Host-") });
  return c.json({ ok: true });
});

/** Current session state for the admin UI. */
authRoutes.get("/me", async (c) => {
  const cookies = parseCookies(c.req.header("cookie"));
  const token = cookies[sessionCookieName(c.env)];
  if (!token) return c.json<MeDTO>({ authenticated: false });

  const session = await findValidSession(c.env.DB, token);
  if (!session || session.githubId !== c.env.ADMIN_GITHUB_ID) {
    return c.json<MeDTO>({ authenticated: false });
  }
  return c.json<MeDTO>({
    authenticated: true,
    user: {
      githubId: session.githubId,
      githubLogin: session.githubLogin,
      avatarUrl: session.avatarUrl,
    },
  });
});
