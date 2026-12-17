import { siteConfig } from "../../src/config/site";
import { whoWeAre, whyWeDoIt } from "../../src/content/about";
import { expect, test } from "./support/fixtures";

/**
 * The about page is about the five people behind PokeCap, and /credits
 * thanks the people whose photos the site uses. The words come from
 * src/content/about.ts, so the tests read them from there rather than
 * repeating copy that the owner may change.
 */

test.describe("about page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/about");
  });

  test("introduces PokeCap with its own sections, each named by its heading", async ({ page }) => {
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toContainText(siteConfig.name);
    for (const block of [whoWeAre, whyWeDoIt]) {
      await expect(main.getByRole("region", { name: block.heading })).toBeVisible();
      await expect(main.getByRole("heading", { level: 2, name: block.heading })).toBeVisible();
      // The first paragraph is there word for word, as plain text.
      await expect(main.getByText(block.paragraphs[0], { exact: true })).toBeVisible();
    }
  });

  test("says plainly that the site is not a shop", async ({ page }) => {
    const main = page.getByRole("main");
    await expect(main.getByText(/not a shop/)).toBeVisible();
  });

  test("puts no note about the scenery photos on the page; the footer links to the photo credits", async ({ page }) => {
    // The owner's rule: scenery photos and clips have no text under them, and are credited only on /credits.
    await expect(page.getByRole("main").getByText(/scenery/i)).toHaveCount(0);
    await expect(page.locator('footer a[href="/credits"]')).toBeVisible();
  });
});

test.describe("photo credits", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/credits");
  });

  test("has its heading and sections", async ({ page }) => {
    const main = page.getByRole("main");
    // The puffy heading draws each letter separately, so check the name a screen reader hears.
    await expect(main.getByRole("heading", { level: 1 })).toHaveAccessibleName("Photo credits");
    await expect(main.getByRole("heading", { level: 2, name: "Nature photos and clips" })).toBeVisible();
  });

  test("every source link leaves the site over https, in a new tab, without giving the other site a handle", async ({
    page,
  }) => {
    const outside = page.getByRole("main").locator('a[href^="http"]');
    const count = await outside.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      const link = outside.nth(index);
      await expect(link).toHaveAttribute("href", /^https:\/\//);
      if ((await link.getAttribute("target")) === "_blank") {
        await expect(link).toHaveAttribute("rel", /noopener/);
        await expect(link).toHaveAttribute("rel", /noreferrer/);
      }
    }
  });
});
