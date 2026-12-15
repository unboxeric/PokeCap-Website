import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Every page a visitor can open. Keep in step with src/app/sitemap.ts. */
const PUBLIC_PAGES = [
  "/",
  "/sell",
  "/schedule",
  "/buy",
  "/guides",
  "/guides/old-pokemon-cards",
  "/guides/graded-pokemon-cards",
  "/contact",
  "/about",
  "/faq",
  "/condition-guide",
  "/privacy",
  "/terms",
] as const;

for (const path of PUBLIC_PAGES) {
  test.describe(`page ${path}`, () => {
    test("loads with the basic page structure", async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);

      await expect(page).toHaveTitle(/PokeCap/);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.getByRole("contentinfo")).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(1);
    });

    test("has no automatic accessibility failures", async ({ page }) => {
      await page.goto(path);
      // Let entrance animations finish so axe measures the final colours.
      await page.waitForTimeout(1500);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual(
        [],
      );
    });

    test("does not scroll sideways on a narrow phone", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      await page.waitForTimeout(800);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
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
