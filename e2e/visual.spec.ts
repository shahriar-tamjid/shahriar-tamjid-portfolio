import { test, expect } from "@playwright/test";
import { openAndSettle } from "./helpers";

/**
 * Visual regression suite.
 *
 * Every public route is captured at the viewport of the current project
 * (mobile 390x844, tablet 820x1180, desktop 1440x900).
 *
 * Baselines are generated with:
 *   npx playwright test visual --update-snapshots
 */
const ROUTES: Array<{ name: string; path: string }> = [
  { name: "home", path: "/" },
  { name: "projects", path: "/projects" },
  { name: "project-detail", path: "/projects/demo-project-1" },
  { name: "services", path: "/services" },
  { name: "store", path: "/store" },
  { name: "blog", path: "/blog" },
  { name: "blog-detail", path: "/blog/demo-post-1" },
  { name: "cv", path: "/cv" },
  { name: "not-found", path: "/this-page-does-not-exist" },
];

for (const route of ROUTES) {
  test(`visual: ${route.path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await openAndSettle(page, route.path);
    await expect(page).toHaveScreenshot(`${route.name}.png`, { fullPage: true });

    expect(errors, "no console errors").toEqual([]);
  });
}
