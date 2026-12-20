import { test, expect } from "@playwright/test";
import { prepareForScreenshot, settlePage } from "./helpers";

/**
 * Behaviour checks for the public site.
 * These protect the non-visual behaviour that must survive the migration.
 */
test.describe("public behaviour", () => {
  test("navbar active pill follows the current route on desktop", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "desktop pill only");
    await prepareForScreenshot(page);
    await page.goto("/projects", { waitUntil: "networkidle" });

    const active = page.locator("a.nav-link.active-desktop");
    await expect(active).toHaveText("Projects");

    const box = page.locator(".navbar .active-box");
    await expect
      .poll(async () => Number(await box.evaluate((el) => getComputedStyle(el).opacity)))
      .toBe(1);

    // The pill must sit on the active link.
    const linkBox = await active.boundingBox();
    const pillBox = await box.boundingBox();
    expect(linkBox && pillBox).toBeTruthy();
    expect(Math.abs((linkBox?.x ?? 0) - (pillBox?.x ?? 0))).toBeLessThan(4);
  });

  test("mobile menu opens and closes", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "mobile only");
    await prepareForScreenshot(page);
    await page.goto("/", { waitUntil: "networkidle" });

    const toggle = page.getByRole("button", { name: "Toggle menu" });
    const nav = page.locator("#primary-nav");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(nav).not.toHaveClass(/\bactive\b/);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(nav).toHaveClass(/\bactive\b/);

    await page.getByRole("link", { name: "Services" }).click();
    await expect(page).toHaveURL(/\/services$/);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  test("route change resets scroll and Lenis is active", async ({ page }, testInfo) => {
    await prepareForScreenshot(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await settlePage(page);

    // Lenis adds the "lenis" class on <html> when it is running.
    await expect(page.locator("html")).toHaveClass(/\blenis\b/);

    await page.evaluate(() => window.scrollTo(0, 800));
    await page.waitForTimeout(200);
    if (testInfo.project.name === "mobile") {
      await page.getByRole("button", { name: "Toggle menu" }).click();
    }
    await page.locator("#primary-nav").getByRole("link", { name: "CV", exact: true }).click();
    await expect(page).toHaveURL(/\/cv$/);
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("reveal animations run and finish visible", async ({ page }) => {
    await prepareForScreenshot(page);
    await page.goto("/", { waitUntil: "networkidle" });

    // At the top, later sections start hidden (opacity 0 via inline style).
    const lastSection = page.locator("section[aria-labelledby='blog-heading'] h2");
    await expect(lastSection).toHaveAttribute("id", "blog-heading");

    await settlePage(page);
    const opacity = await lastSection.evaluate((el) => {
      // Motion sets opacity on the Reveal wrapper (parent of the content).
      let node: HTMLElement | null = el.parentElement;
      while (node && !node.style.opacity) node = node.parentElement;
      return node ? getComputedStyle(node).opacity : "1";
    });
    expect(Number(opacity)).toBe(1);
  });

  test("project card lifts on hover", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "hover check on desktop only");
    await prepareForScreenshot(page);
    await page.goto("/projects", { waitUntil: "networkidle" });
    await settlePage(page);

    const card = page.locator("article.card-surface").first();
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await card.hover();
    await expect
      .poll(async () => {
        const transform = await card.evaluate((el) => getComputedStyle(el).transform);
        return transform === "none" ? 0 : Math.abs(Number(transform.split(",")[5]?.replace(")", "")));
      })
      .toBeGreaterThan(0.5);
  });

  test("store affiliate links keep sponsored rel", async ({ page }) => {
    await prepareForScreenshot(page);
    await page.goto("/store", { waitUntil: "networkidle" });
    const links = page.locator("main a.btn-primary");
    const count = await links.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      await expect(links.nth(i)).toHaveAttribute("rel", "noopener noreferrer sponsored");
    }
  });
});
