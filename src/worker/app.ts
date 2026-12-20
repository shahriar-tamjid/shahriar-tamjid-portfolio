import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./env";

/** Consistent JSON error shape used by every API route. */
export type ApiError = {
  error: string;
  message?: string;
  fields?: Record<string, string[]>;
};

/** Build the Hono application (also used directly in tests). */
export function createApp() {
  const app = new Hono<AppEnv>();

  // Sensible security headers on every Worker response.
  app.use(
    "*",
    secureHeaders({
      xFrameOptions: "DENY",
      referrerPolicy: "strict-origin-when-cross-origin",
      xContentTypeOptions: "nosniff",
      strictTransportSecurity: "max-age=31536000; includeSubDomains",
    })
  );

  // Lightweight request logging.
  app.use("*", async (c, next) => {
    const started = Date.now();
    await next();
    const ms = Date.now() - started;
    console.log(`${c.req.method} ${new URL(c.req.url).pathname} ${c.res.status} ${ms}ms`);
  });

  // Global error handler: always JSON for API/media, never HTML.
  app.onError((err, c) => {
    console.error("[worker] unhandled error:", err);
    return c.json<ApiError>({ error: "internal_error", message: "Something went wrong." }, 500);
  });

  // Health check.
  app.get("/api/health", (c) =>
    c.json({ ok: true, service: "shahriar-tamjid-portfolio", time: new Date().toISOString() })
  );

  // Unknown API/media paths always return JSON 404 (never the SPA HTML).
  app.notFound((c) => {
    const path = new URL(c.req.url).pathname;
    if (path.startsWith("/api/") || path.startsWith("/media/")) {
      return c.json<ApiError>({ error: "not_found", message: "Resource not found." }, 404);
    }
    return c.text("Not found", 404);
  });

  return app;
}

/** RPC type for the typed Hono client (`hc<AppType>`). */
export type AppType = ReturnType<typeof createApp>;
