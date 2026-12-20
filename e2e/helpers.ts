import type { Page } from "@playwright/test";

/** Fixed time used to keep the footer year (and any date) stable in snapshots. */
const FIXED_TIME = new Date("2026-01-15T12:00:00.000Z");

/**
 * Prepare a page for deterministic screenshots:
 * - freeze Date
 * - wait for fonts
 * - scroll through the page once so Motion reveal animations fire and finish
 * - scroll back to the top and wait for all animations to settle
 */
export async function prepareForScreenshot(page: Page): Promise<void> {
  await page.addInitScript((fixed) => {
    const RealDate = Date;
    // Minimal stable Date substitute; only what the app uses (getFullYear / now).
    const FakeDate = class extends RealDate {
      constructor(...args: unknown[]) {
        if (args.length === 0) {
          super(fixed);
        } else {
          // @ts-expect-error forwarded arguments
          super(...args);
        }
      }
      static now() {
        return new RealDate(fixed).getTime();
      }
    };
    // eslint-disable-next-line no-global-assign
    Date = FakeDate as DateConstructor;
  }, FIXED_TIME.toISOString());

  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForLoadState("networkidle");
}

/** Scroll through the whole page to trigger every reveal animation, then return to top. */
export async function settlePage(page: Page): Promise<void> {
  await page.evaluate(async () => {
    // Make sure fonts are ready before we measure anything.
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  });

  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = 500;
  for (let y = 0; y <= height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);

  // Wait until every running animation has finished.
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"), undefined, {
      timeout: 5000,
    })
    .catch(() => undefined);
  await page.waitForTimeout(200);
}

/** Navigate to a route and settle the page for a visual snapshot. */
export async function openAndSettle(page: Page, path: string): Promise<void> {
  await prepareForScreenshot(page);
  await page.goto(path, { waitUntil: "networkidle" });
  await page.waitForLoadState("networkidle");
  await settlePage(page);
}
