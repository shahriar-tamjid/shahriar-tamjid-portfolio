import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../env";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF defence for state-changing requests: the Origin header must match the
 * request origin (or PUBLIC_ORIGIN). Combined with SameSite=Lax cookies.
 */
export const csrfProtection: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (SAFE_METHODS.has(c.req.method)) {
    return next();
  }
  const origin = c.req.header("origin");
  const requestOrigin = new URL(c.req.url).origin;
  const allowed = new Set<string>([requestOrigin]);
  if (c.env.PUBLIC_ORIGIN) {
    try {
      allowed.add(new URL(c.env.PUBLIC_ORIGIN).origin);
    } catch {
      // Ignore a malformed PUBLIC_ORIGIN; the request origin still matches.
    }
  }
  if (!origin || !allowed.has(origin)) {
    return c.json({ error: "csrf_failed", message: "Request origin not allowed." }, 403);
  }
  return next();
};
