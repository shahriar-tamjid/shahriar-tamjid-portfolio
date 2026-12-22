import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright configuration.
 *
 * - Visual regression suite runs against the production preview server.
 * - Three viewports: mobile (390x844), tablet (820x1180) and desktop (1440x900).
 * - Baselines live in e2e/baselines/<platform>/<project>/<name>.png.
 *   Font rasterisation differs between operating systems, so each platform
 *   keeps its own set (win32 for local Windows, linux for CI).
 */
const PORT = Number(process.env.E2E_PORT ?? 4173);
const BASE_URL = process.env.E2E_BASE_URL ?? `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [["list"]],
  snapshotPathTemplate: "{testDir}/baselines/{platform}/{projectName}/{arg}{ext}",
  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.002,
      animations: "disabled",
      caret: "hide",
      scale: "css",
    },
  },
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    deviceScaleFactor: 1,
    colorScheme: "dark",
  },
  projects: [
    {
      name: "mobile",
      testIgnore: ["**/admin.spec.ts", "**/a11y.spec.ts"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
    },
    {
      name: "tablet",
      testIgnore: ["**/admin.spec.ts", "**/a11y.spec.ts"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1 },
    },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
    },
  ],
  webServer: process.env.E2E_NO_SERVER
    ? undefined
    : {
        command: `npm run preview -- --port ${PORT} --strictPort --host 127.0.0.1`,
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
