/**
 * Post-deploy smoke test.
 *
 * Usage: npx tsx scripts/smoke.ts https://your-worker.workers.dev
 *
 * Checks:
 *  - /api/health returns ok
 *  - /api/public/bootstrap matches the shared Zod schema
 *  - / and /cv return 200 HTML
 *  - /api/admin/projects returns 401 without a session
 *  - /admin serves the SPA HTML with noindex and CSP headers
 *  - security headers are present on API and HTML responses
 */
import { bootstrapSchema } from "../src/shared/schemas";

const base = (process.argv[2] ?? process.env.SMOKE_URL ?? "").replace(/\/$/, "");
if (!base) {
  console.error("Usage: npx tsx scripts/smoke.ts <base-url>");
  process.exit(1);
}

let failures = 0;
function check(name: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function main(): Promise<void> {
  const health = await fetch(`${base}/api/health`);
  const healthBody = (await health.json().catch(() => null)) as { ok?: boolean } | null;
  check("/api/health 200 ok", health.status === 200 && healthBody?.ok === true, `status ${health.status}`);

  const bootstrap = await fetch(`${base}/api/public/bootstrap`, { headers: { "Cache-Control": "no-cache" } });
  const payload: unknown = await bootstrap.json().catch(() => null);
  const parsed = bootstrapSchema.safeParse(payload);
  check(
    "/api/public/bootstrap matches schema",
    bootstrap.status === 200 && parsed.success,
    parsed.success ? "valid" : JSON.stringify(parsed.error.issues.slice(0, 3))
  );
  check("bootstrap has ETag", Boolean(bootstrap.headers.get("etag")));
  check(
    "bootstrap has security headers",
    bootstrap.headers.get("x-content-type-options") === "nosniff" &&
      bootstrap.headers.get("x-frame-options") === "DENY" &&
      Boolean(bootstrap.headers.get("referrer-policy"))
  );

  for (const path of ["/", "/cv"]) {
    const response = await fetch(`${base}${path}`);
    const text = await response.text();
    check(`${path} returns 200 HTML`, response.status === 200 && text.includes("<div id=\"root\">"), `status ${response.status}`);
  }

  const adminApi = await fetch(`${base}/api/admin/projects`);
  check("/api/admin/projects is 401 without a session", adminApi.status === 401, `status ${adminApi.status}`);

  const adminPage = await fetch(`${base}/admin`);
  const adminHtml = await adminPage.text();
  const robots = adminPage.headers.get("x-robots-tag") ?? "";
  check(
    "/admin serves the SPA with noindex",
    adminPage.status === 200 && adminHtml.includes("<div id=\"root\">") && robots.includes("noindex"),
    `status ${adminPage.status}, x-robots-tag: ${robots || "(none)"}`
  );
  check("/admin has Content-Security-Policy", Boolean(adminPage.headers.get("content-security-policy")));

  console.log(failures === 0 ? "\nAll smoke checks passed." : `\n${failures} smoke check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error: unknown) => {
  console.error("Smoke test crashed:", error);
  process.exit(1);
});
