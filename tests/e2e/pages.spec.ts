import { STATIC_PAGES } from "../../src/content/site-map";
import {
  axeViolations,
  expect,
  isNarrow,
  sidewaysOverflow,
  test,
  waitForSettledView,
  watchPageErrors,
} from "./support/fixtures";

/**
 * Every public page, read from the same list as the sitemap
 * (src/content/site-map.ts), so a new page or guide is checked as soon as it
 * is listed there.
 */
const PUBLIC_PAGES = STATIC_PAGES.map((entry) => entry.path);

test("the page list covers the main pages and the guides", () => {
  for (const path of ["/", "/sell", "/buy", "/schedule", "/contact", "/about", "/credits", "/guides"]) {
    expect(PUBLIC_PAGES).toContain(path);
  }
  expect(PUBLIC_PAGES.filter((path) => path.startsWith("/guides/")).length).toBeGreaterThan(0);
});

for (const path of PUBLIC_PAGES) {
  test.describe(`page ${path}`, () => {
    test("loads with one main heading, the landmarks and no errors in the console", async ({ page }) => {
      const errors = watchPageErrors(page);
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);

      await expect(page).toHaveTitle(/PokeCap/);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByRole("main")).toHaveCount(1);
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.getByRole("contentinfo")).toBeVisible();
      if (isNarrow(page)) {
        // Phones and tablets: the main navigation sits behind the menu button.
        await expect(page.getByRole("banner").getByRole("button", { name: "Open menu" })).toBeVisible();
      } else {
        await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(1);
      }

      // Errors can arrive after the first paint (hydration, late images), so wait for the page to settle first.
      await page.waitForLoadState("load");
      await waitForSettledView(page);
      expect(errors).toEqual([]);
    });

    test("has no automatic accessibility failures", async ({ page }) => {
      await page.goto(path);
      // Let entrance animations finish so axe measures the final colours.
      await waitForSettledView(page);
      expect(await axeViolations(page)).toEqual([]);
    });

    test("does not scroll sideways on a 320px wide phone", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      await waitForSettledView(page);
      expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
    });
  });
}

test("the skip link is the first stop and moves focus to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});

test("an unknown address shows the friendly not-found page", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.getByRole("main").getByRole("link", { name: /sell/i }).first()).toBeVisible();
});

test("archived shop addresses are gone", async ({ page }) => {
  for (const path of ["/shop", "/cart", "/checkout", "/account", "/sign-up"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
  }
});
