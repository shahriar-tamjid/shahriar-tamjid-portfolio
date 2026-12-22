import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { addAdminSessionCookie } from "./helpers";

/** Accessibility smoke test: axe-core on the admin login page and two admin screens. */

const TSX_CLI = path.join(process.cwd(), "node_modules", "tsx", "dist", "cli.mjs");
const BASE_URL = process.env.E2E_BASE_URL ?? `http://127.0.0.1:${process.env.E2E_PORT ?? 4173}`;

function createTestSession(): { token: string; cookieName: string } {
  const out = execFileSync(process.execPath, [TSX_CLI, "scripts/create-test-session.ts", "--json"], {
    encoding: "utf8",
    cwd: process.cwd(),
  });
  const line = out
    .split(/\r?\n/)
    .map((item) => item.trim())
    .reverse()
    .find((item) => item.startsWith("{"));
  if (!line) throw new Error(`create-test-session did not return JSON: ${out}`);
  return JSON.parse(line) as { token: string; cookieName: string };
}

async function assertNoSeriousViolations(page: import("@playwright/test").Page, label: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  expect(
    serious.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target.join(" ")),
    })),
    `${label}: serious or critical axe violations`
  ).toEqual([]);
}

test.describe("admin accessibility", () => {
  // playwright.config.ts ignores this file in the mobile and tablet projects.

  let session: { token: string; cookieName: string };

  test.beforeAll(() => {
    session = createTestSession();
  });

  test("login page", async ({ context, page }) => {
    await context.clearCookies();
    await page.goto("/admin/login");
    await expect(page.getByRole("heading", { name: "Admin sign in" })).toBeVisible();
    await assertNoSeriousViolations(page, "/admin/login");
  });

  test("dashboard and projects list", async ({ context, page }) => {
    await addAdminSessionCookie(context, BASE_URL, session);

    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await assertNoSeriousViolations(page, "/admin");

    await page.goto("/admin/projects");
    await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
    await assertNoSeriousViolations(page, "/admin/projects");
  });

  test("mobile menu is reachable on a phone viewport", async ({ context, page }) => {
    await addAdminSessionCookie(context, BASE_URL, session);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    const menuButton = page.getByRole("button", { name: "Menu" });
    await expect(menuButton).toBeVisible();
    await menuButton.click();
    await expect(page.getByRole("link", { name: "Site settings", exact: true })).toBeVisible();
    await assertNoSeriousViolations(page, "/admin (mobile, menu open)");
  });
});
