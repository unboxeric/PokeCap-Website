import { expect, test } from "./support/fixtures";

/**
 * The production build with an empty environment, as a fresh deploy without
 * keys would be. Runs only in the "production" project (PW_PRODUCTION=1, after
 * `npm run build`), because the main test server is `next dev` with the
 * admin preview switched on, where /admin is open on purpose.
 */

test.describe("production build without Clerk", () => {
  for (const path of [
    "/admin",
    "/admin/schedule",
    "/admin/sell-requests",
    "/admin/messages",
    "/admin/data",
    "/admin/media",
    "/admin/setup",
  ]) {
    test(`${path} is not found`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.locator("h1")).toHaveCount(1);
      // No sample rows and no admin navigation leak out.
      await expect(page.getByRole("navigation", { name: "Admin" })).toHaveCount(0);
      await expect(page.getByText("Preview with sample data")).toHaveCount(0);
    });
  }

  test("sign-in says it is not switched on yet", async ({ page }) => {
    const response = await page.goto("/sign-in");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/not switched on/i);
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });

  test("the schedule shows no sample events", async ({ page }) => {
    await page.goto("/schedule");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/\(example\)/)).toHaveCount(0);
  });
});
