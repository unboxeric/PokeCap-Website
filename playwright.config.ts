import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests: user journeys plus automated accessibility checks (axe).
 *
 * They run against the site in demo mode (no service keys), which is how a
 * fresh checkout behaves. Point PLAYWRIGHT_BASE_URL at an already running
 * site to skip starting one.
 *
 * Chromium (desktop and phone) runs by default. Set PW_ALL_BROWSERS=1 to add
 * Firefox and WebKit (Safari's engine) for cross-browser coverage.
 */
const PORT = 3200;
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${PORT}`;
const allBrowsers = process.env.PW_ALL_BROWSERS === "1";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: "off",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "phone-chromium", use: { ...devices["Pixel 7"] } },
    ...(allBrowsers
      ? [
          { name: "desktop-firefox", use: { ...devices["Desktop Firefox"] } },
          { name: "desktop-webkit", use: { ...devices["Desktop Safari"] } },
          { name: "phone-webkit", use: { ...devices["iPhone 15"] } },
        ]
      : []),
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: `npx next dev -p ${PORT}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        // Demo mode, with the local-only admin preview so admin screens can be tested.
        env: { ADMIN_DEMO_PREVIEW: "1", NEXT_PUBLIC_SITE_URL: baseURL },
      },
});
