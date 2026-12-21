import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../env";
import { findValidSession, parseCookies, SESSION_COOKIE, touchSession } from "../services/session";

/** Session cookie name: `__Host-` in production (needs Secure, Path=/, no Domain). */
export function sessionCookieName(env: { PUBLIC_ORIGIN: string }): string {
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)/.test(env.PUBLIC_ORIGIN);
  return isLocal ? "admin_session" : SESSION_COOKIE;
}

/**
 * Require a valid admin session. Sets `c.var.adminUser` on success.
 * Sessions are matched by token hash and the stored GitHub ID must equal
 * the allow-listed ADMIN_GITHUB_ID (never a username or email).
 */
export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const cookies = parseCookies(c.req.header("cookie"));
  const token = cookies[sessionCookieName(c.env)];
  if (!token) {
    return c.json({ error: "unauthorised", message: "Sign in to continue." }, 401);
  }

  const session = await findValidSession(c.env.DB, token);
  if (!session) {
    return c.json({ error: "unauthorised", message: "Your session has expired. Sign in again." }, 401);
  }

  if (session.githubId !== c.env.ADMIN_GITHUB_ID) {
    return c.json({ error: "forbidden", message: "This account is not allowed." }, 403);
  }

  const expiresAt = await touchSession(c.env.DB, session.id, session.expiresAt);
  const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  c.header(
    "Set-Cookie",
    `${sessionCookieName(c.env)}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${
      sessionCookieName(c.env).startsWith("__Host-") ? "; Secure" : ""
    }`,
    { append: true }
  );

  c.set("adminUser", {
    sessionId: session.id,
    githubId: session.githubId,
    githubLogin: session.githubLogin,
    avatarUrl: session.avatarUrl,
  });

  await next();
};
