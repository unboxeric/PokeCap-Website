import { siteConfig } from "../../src/config/site";
import { expect, test } from "./support/fixtures";

/** The site header's Instagram button. Instagram itself is never contacted: the request is answered locally. */

const INSTAGRAM = siteConfig.social.instagram;

test.describe("header Instagram link", () => {
  test.skip(!INSTAGRAM, "No Instagram profile is set in src/config/site.ts, so the header has no link.");

  test("points at the profile in the config and opens it in a new tab with a safe rel", async ({ page }) => {
    await page.goto("/");
    // Below 640px wide the bar has no room for it (the footer still links to Instagram), so find it by address.
    const link = page.getByRole("banner").locator(`a[href="${INSTAGRAM}"]`);
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute("href", INSTAGRAM);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /\bnoopener\b/);
    await expect(link).toHaveAttribute("rel", /\bnoreferrer\b/);
    // Someone using a screen reader is told before the new tab opens.
    // (Checked on the attribute: a hidden element has no accessible name at all.)
    await expect(link).toHaveAttribute("aria-label", /opens in a new tab/);
  });

  test("clicking it opens a new tab that cannot reach back into PokeCap", async ({ page, context }) => {
    // Below 640px wide the header hides the button (the footer links to Instagram instead), so click it at desktop width.
    await page.setViewportSize({ width: 1280, height: 800 });
    await context.route(`${new URL(INSTAGRAM).origin}/**`, (route) =>
      route.fulfill({ status: 200, contentType: "text/html", body: "<title>Instagram stand-in</title>" }),
    );
    await page.goto("/");

    const popupOpened = page.waitForEvent("popup");
    await page
      .getByRole("banner")
      .getByRole("link", { name: /Instagram/ })
      .click();
    const popup = await popupOpened;
    await popup.waitForLoadState();

    expect(popup.url()).toBe(INSTAGRAM);
    // noopener: the new tab gets no window.opener; noreferrer: it is not told which page sent it.
    expect(await popup.evaluate(() => window.opener)).toBeNull();
    expect(await popup.evaluate(() => document.referrer)).toBe("");
    // The site itself stays where it was.
    expect(new URL(page.url()).pathname).toBe("/");
  });
});
