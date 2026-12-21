import { env } from "cloudflare:test";
import { createApp } from "../src/worker/app";
import { createSession, sha256Hex, SESSION_COOKIE } from "../src/worker/services/session";

export const ADMIN_GITHUB_ID = "123456";

/** The test environment's bindings (wrangler.jsonc + miniflare overrides). */
export function testEnv(overrides: Record<string, string> = {}) {
  return {
    ...env,
    GITHUB_CLIENT_ID: "test-client-id",
    GITHUB_CLIENT_SECRET: "test-client-secret",
    ADMIN_GITHUB_ID,
    SESSION_SECRET: "test-session-secret",
    PUBLIC_ORIGIN: "https://portfolio.test",
    ...overrides,
  } as unknown as typeof env;
}

export function app() {
  return createApp();
}

/** Create a valid session for the allow-listed admin and return its token. */
export async function createAdminToken(githubId = ADMIN_GITHUB_ID): Promise<string> {
  const { token } = await createSession(env.DB, {
    githubId,
    githubLogin: "tamjid",
    avatarUrl: null,
  });
  return token;
}

/** Cookie header for an authenticated admin request. */
export async function adminCookie(token: string): Promise<string> {
  return `${SESSION_COOKIE}=${token}`;
}

/** Insert a session row directly with a custom expiry (for expiry tests). */
export async function createExpiredSession(githubId = ADMIN_GITHUB_ID): Promise<string> {
  const token = "expired-token-" + crypto.randomUUID();
  const tokenHash = await sha256Hex(token);
  await env.DB.prepare(
    "INSERT INTO sessions (id, token_hash, github_id, github_login, avatar_url, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(crypto.randomUUID(), tokenHash, githubId, "tamjid", null, Date.now() - 1000, Date.now() - 8000)
    .run();
  return token;
}

/** Request helper bound to the test environment. */
export async function request(
  path: string,
  init: RequestInit & { json?: unknown; cookie?: string; origin?: string } = {},
  envOverrides: Record<string, string> = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  let body = init.body;
  if (init.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }
  if (init.cookie) headers.set("Cookie", init.cookie);
  if (init.origin) headers.set("Origin", init.origin);
  return app().request(
    `https://portfolio.test${path}`,
    { ...init, body, headers },
    testEnv(envOverrides)
  );
}
