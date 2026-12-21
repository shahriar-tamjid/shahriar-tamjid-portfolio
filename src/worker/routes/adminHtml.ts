import { Hono } from "hono";
import type { AppEnv } from "../env";

export const adminHtmlRoutes = new Hono<AppEnv>();

/** CSP for the admin SPA: self + Google Fonts (Inter, Material Symbols Rounded). */
const ADMIN_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join("; ");

async function serveAdminHtml(c: { req: { raw: Request; url: string }; env: AppEnv["Bindings"] }): Promise<Response> {
  if (!c.env.ASSETS) {
    return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const indexUrl = new URL("/index.html", c.req.url).toString();
  const asset = await c.env.ASSETS.fetch(new Request(indexUrl, { method: "GET" }));
  const body = await asset.text();
  const headers = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Security-Policy": ADMIN_CSP,
    "X-Robots-Tag": "noindex, nofollow",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });
  return new Response(body, { status: asset.status === 200 ? 200 : 200, headers });
}

// `/admin` and every `/admin/*` path serve the SPA HTML with admin headers.
adminHtmlRoutes.get("*", (c) => serveAdminHtml(c));
