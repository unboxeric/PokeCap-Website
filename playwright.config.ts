import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests: user journeys plus automated accessibility checks (axe).
 *
 * They run against the site in demo mode (no service keys), which is how a
 * fresh checkout behaves. Point PLAYWRIGHT_BASE_URL at an already running
 * site to skip starting one (it must be `next dev` with ADMIN_DEMO_PREVIEW=1,
 * as below, for the admin and schedule tests).
 *
 * Chromium (desktop and phone) runs by default. Set PW_ALL_BROWSERS=1 to add
 * Firefox and WebKit (Safari's engine) for cross-browser coverage.
 *
 * Set PW_PRODUCTION=1 after `npm run build` to also check the production build
 * with an empty environment (tests/e2e/production.spec.ts: /admin is a 404
 * without Clerk). It is served by `next start` on its own port.
 */
const PORT = 3200;
const PRODUCTION_PORT = 3201;
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${PORT}`;
const productionURL = process.env.PLAYWRIGHT_PRODUCTION_URL ?? `http://localhost:${PRODUCTION_PORT}`;
const allBrowsers = process.env.PW_ALL_BROWSERS === "1";
const withProduction = process.env.PW_PRODUCTION === "1";

/** The production checks only make sense against the production server. */
const PRODUCTION_SPEC = /production\.spec\.ts$/;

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
    { name: "desktop-chromium", testIgnore: PRODUCTION_SPEC, use: { ...devices["Desktop Chrome"] } },
    { name: "phone-chromium", testIgnore: PRODUCTION_SPEC, use: { ...devices["Pixel 7"] } },
    ...(allBrowsers
      ? [
          { name: "desktop-firefox", testIgnore: PRODUCTION_SPEC, use: { ...devices["Desktop Firefox"] } },
          { name: "desktop-webkit", testIgnore: PRODUCTION_SPEC, use: { ...devices["Desktop Safari"] } },
          { name: "phone-webkit", testIgnore: PRODUCTION_SPEC, use: { ...devices["iPhone 15"] } },
        ]
      : []),
    ...(withProduction
      ? [
          {
            name: "production-chromium",
            testMatch: PRODUCTION_SPEC,
            use: { ...devices["Desktop Chrome"], baseURL: productionURL },
          },
        ]
      : []),
  ],
  webServer: [
    ...(process.env.PLAYWRIGHT_BASE_URL
      ? []
      : [
          {
            command: `npx next dev -p ${PORT}`,
            url: baseURL,
            reuseExistingServer: !process.env.CI,
            timeout: 180_000,
            // Demo mode, with the local-only admin preview so admin screens can be tested.
            env: { ADMIN_DEMO_PREVIEW: "1", NEXT_PUBLIC_SITE_URL: baseURL },
          },
        ]),
    ...(withProduction && !process.env.PLAYWRIGHT_PRODUCTION_URL
      ? [
          {
            // Needs a finished `npm run build`. No ADMIN_DEMO_PREVIEW: it is never on in production anyway.
            command: `npx next start -p ${PRODUCTION_PORT}`,
            url: productionURL,
            reuseExistingServer: !process.env.CI,
            timeout: 120_000,
            env: { NEXT_PUBLIC_SITE_URL: productionURL },
          },
        ]
      : []),
  ],
});
