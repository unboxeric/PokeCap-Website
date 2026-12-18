import { axeViolations, expect, sidewaysOverflow, test, waitForSettledView } from "./support/fixtures";

/**
 * /sign-in without Clerk keys (demo mode): a calm notice instead of a form,
 * because Clerk's components cannot be drawn without keys. Sign-in is only
 * for the people who run PokeCap; visitors never need it.
 */

test.describe("sign-in in demo mode", () => {
  for (const path of ["/sign-in", "/sign-in/factor-one"]) {
    test(`${path} says sign-in is not switched on and points visitors back`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);

      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(/not switched on/i);
      // No Clerk form, and nothing that asks for a password.
      await expect(page.locator('input[type="password"]')).toHaveCount(0);
      await expect(page.getByRole("main").getByRole("textbox")).toHaveCount(0);

      // Ways back for a visitor who landed here by accident.
      const main = page.getByRole("main");
      await expect(main.locator('a[href="/"]').first()).toBeVisible();
      await expect(main.locator('a[href="/contact"]').first()).toBeVisible();
    });
  }

  test("is kept out of search engines", async ({ page }) => {
    await page.goto("/sign-in");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("has no automatic accessibility failures", async ({ page }) => {
    await page.goto("/sign-in");
    // Let entrance animations finish so axe measures the final colours.
    await waitForSettledView(page);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("does not scroll sideways on a 320px wide phone", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/sign-in");
    await waitForSettledView(page);
    expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
  });

  test("there is no sign-up page", async ({ page }) => {
    const response = await page.goto("/sign-up");
    expect(response?.status()).toBe(404);
  });
});
