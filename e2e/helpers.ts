import type { BrowserContext, Page } from "@playwright/test";

/** Fixed time used to keep the footer year (and any date) stable in snapshots. */
const FIXED_TIME = new Date("2026-01-15T12:00:00.000Z");

/**
 * Freeze Date so the footer year is stable across runs.
 * Call before the first navigation.
 */
export async function freezeDate(page: Page): Promise<void> {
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
}

/**
 * Navigate and wait until the app shell has rendered, fonts are ready and
 * all images have finished loading.
 *
 * Note: Playwright's `networkidle` can stall on reloads against the local
 * Worker preview (a browser-side duplicate request stays open), so we wait
 * on concrete signals instead.
 */
export async function gotoApp(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: "load" });
  await page
    .waitForLoadState("networkidle", { timeout: 3000 })
    .catch(() => undefined);
  await page
    .waitForFunction(() => document.querySelector("footer") !== null || document.querySelector("h1") !== null, undefined, {
      timeout: 15000,
    });
  await page.evaluate(async () => {
    await Promise.race([
      document.fonts?.ready ?? Promise.resolve(),
      new Promise<void>((resolve) => setTimeout(resolve, 5000)),
    ]);
    // Only wait for eagerly loaded images; lazy images below the fold load
    // when settlePage scrolls through the page.
    const eager = Array.from(document.images).filter((img) => img.loading !== "lazy");
    await Promise.race([
      Promise.all(
        eager.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                img.onload = () => resolve();
                img.onerror = () => resolve();
              })
        )
      ),
      new Promise<void>((resolve) => setTimeout(resolve, 5000)),
    ]);
  });
}

/** Prepare a page for deterministic screenshots: freeze Date. */
export async function prepareForScreenshot(page: Page): Promise<void> {
  await freezeDate(page);
}

/** Scroll through the whole page to trigger every reveal animation, then return to top. */
export async function settlePage(page: Page): Promise<void> {
  await page.evaluate(async () => {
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
  // Lazy images have now been requested; wait for them (bounded).
  await page
    .waitForFunction(() => Array.from(document.images).every((img) => img.complete), undefined, { timeout: 4000 })
    .catch(() => undefined);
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
  await gotoApp(page, path);
  await settlePage(page);
}

/**
 * Add the admin session cookie to a browser context. Works for both the local
 * `admin_session` cookie and the production `__Host-admin_session` cookie.
 */
export async function addAdminSessionCookie(
  context: BrowserContext,
  baseUrl: string,
  session: { token: string; cookieName: string }
): Promise<void> {
  await context.addCookies([
    {
      name: session.cookieName,
      value: session.token,
      url: baseUrl,
      httpOnly: true,
      sameSite: "Lax",
      secure: session.cookieName.startsWith("__Host-"),
    },
  ]);
}
