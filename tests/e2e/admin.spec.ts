import type { Locator, Page } from "@playwright/test";
import {
  SAMPLE,
  axeViolations,
  expect,
  expectFieldError,
  gotoAdmin,
  sidewaysOverflow,
  test,
  waitForSettledView,
} from "./support/fixtures";

/**
 * The owner's admin area, in the local preview (ADMIN_DEMO_PREVIEW=1, no
 * Clerk, no database): sign-in is skipped, every row is made up and nothing
 * is saved. The tests check what the owner can see and do there.
 */

const ADMIN_PAGES = [
  "/admin",
  "/admin/schedule",
  "/admin/schedule/new",
  `/admin/schedule/${SAMPLE.publishedEvent}`,
  "/admin/sell-requests",
  `/admin/sell-requests/${SAMPLE.sellRequestHttps}`,
  "/admin/messages",
  `/admin/messages/${SAMPLE.message}`,
  "/admin/data",
  "/admin/media",
  "/admin/setup",
] as const;

/** The sections in the admin navigation, in order, with the page each opens. */
const SECTIONS = [
  { name: "Overview", path: "/admin" },
  { name: "Vending schedule", path: "/admin/schedule" },
  { name: "Sell requests", path: "/admin/sell-requests" },
  { name: "Messages", path: "/admin/messages" },
  { name: "Stored data", path: "/admin/data" },
  { name: "Media", path: "/admin/media" },
  { name: "Setup", path: "/admin/setup" },
] as const;

/** What a save or delete says in the preview, where there is no database. */
const NOT_CONNECTED = "The database is not connected, so nothing was changed.";

function adminNav(page: Page): Locator {
  return page.getByRole("navigation", { name: "Admin" });
}

/** Waits for the parts of an admin page that stream in after the header ("Loading the schedule…"). */
async function waitForAdminData(page: Page): Promise<void> {
  await expect(page.getByRole("main").getByRole("status").filter({ hasText: "…" })).toHaveCount(0);
}

/** Counts the POST requests (server actions) the page sends from now on. */
function countPosts(page: Page): { readonly count: number } {
  const counter = { count: 0 };
  page.on("request", (request) => {
    if (request.method() === "POST") counter.count += 1;
  });
  return counter;
}

for (const path of ADMIN_PAGES) {
  test.describe(`admin page ${path}`, () => {
    test("opens in the preview with the sample-data banner and one main heading", async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("note").filter({ hasText: "Preview with sample data" })).toBeVisible();
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(adminNav(page)).toBeVisible();
      // Not for search engines.
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    });

    test("has no automatic accessibility failures", async ({ page }) => {
      await gotoAdmin(page, path);
      await waitForAdminData(page);
      // Let entrance animations finish so axe measures the final colours.
      await waitForSettledView(page);
      expect(await axeViolations(page)).toEqual([]);
    });

    test("does not scroll sideways on a 320px wide phone", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await gotoAdmin(page, path);
      await waitForAdminData(page);
      expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
    });
  });
}

// The links that open one record (a row's name in a table, a date in the schedule list) are
// tap targets: at least 44px tall, as CLAUDE.md asks, on a phone as well as on a laptop.
for (const path of ["/admin", "/admin/sell-requests", "/admin/messages", "/admin/schedule", "/admin/data"]) {
  test(`record links are at least 44px tall on ${path}`, async ({ page }) => {
    await gotoAdmin(page, path);
    await waitForAdminData(page);
    const heights = await page
      .locator("main th[scope=row] a.link, main li a.link[href^='/admin/schedule/']")
      .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
    expect(heights.length).toBeGreaterThan(0);
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
  });
}

test.describe("admin navigation", () => {
  test("Tab reaches the admin navigation, and Enter opens each section and marks it as the current page", async ({
    page,
  }) => {
    await gotoAdmin(page, "/admin");
    const first = adminNav(page).getByRole("link", { name: SECTIONS[0].name });

    // From the top of the page, the keyboard alone gets to the admin links.
    await page.locator("body").focus();
    let reached = false;
    for (let presses = 0; presses < 60 && !reached; presses += 1) {
      await page.keyboard.press("Tab");
      reached = await first.evaluate((link) => link === document.activeElement);
    }
    expect(reached, "Tab never reached the first admin link").toBe(true);

    for (const [index, section] of SECTIONS.entries()) {
      const link = adminNav(page).getByRole("link", { name: section.name });
      if (index > 0) {
        // The next section is the next Tab stop.
        await page.keyboard.press("Tab");
      }
      await expect(link).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(new RegExp(`${section.path}$`));
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(link).toHaveAttribute("aria-current", "page");
      // Only one section is current at a time.
      await expect(adminNav(page).locator('[aria-current="page"]')).toHaveCount(1);
      // Carry on from the link just used, as a keyboard user would after the page changes.
      await link.focus();
    }
  });

  test("an entry beneath a section keeps that section marked", async ({ page }) => {
    await gotoAdmin(page, `/admin/schedule/${SAMPLE.publishedEvent}`);
    await expect(adminNav(page).getByRole("link", { name: "Vending schedule" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });
});

test.describe("adding a date to the schedule", () => {
  function fields(page: Page) {
    return {
      title: page.getByLabel("Name of the show or market"),
      startsOn: page.getByLabel("Date (first day)"),
      endsOn: page.getByLabel(/^Last day/),
      link: page.getByLabel(/^Link to the event/),
      published: page.getByRole("checkbox", { name: /Show on the website/ }),
      save: page.getByRole("button", { name: "Add to the schedule" }),
    };
  }

  test.beforeEach(async ({ page }) => {
    await gotoAdmin(page, "/admin/schedule/new");
    await waitForAdminData(page);
  });

  test("an empty save names the two needed fields, ties each message to its field and saves nothing", async ({
    page,
  }) => {
    const posts = countPosts(page);
    const form = fields(page);
    await form.save.click();

    const alert = page.getByRole("main").getByRole("alert");
    await expect(alert).toContainText("2 fields need another look");
    await expectFieldError(form.title, /Enter a name for the event\./);
    await expectFieldError(form.startsOn, /Choose the date the event starts\./);
    await expect(form.endsOn).not.toHaveAttribute("aria-invalid", "true");
    // Caught in the browser: nothing went to the server.
    expect(posts.count).toBe(0);

    // Each problem links to its field.
    await alert.getByRole("link", { name: "Enter a name for the event." }).click();
    await expect(form.title).toBeFocused();
  });

  test("a last day before the first day and a link that is not https are refused", async ({ page }) => {
    const form = fields(page);
    await form.title.fill("Test show");
    await form.startsOn.fill("2027-03-14");
    await form.endsOn.fill("2027-03-13");
    await form.link.fill("http://example.com/card-show");
    await form.save.click();

    await expectFieldError(form.endsOn, /The last day cannot be before the first day\./);
    await expectFieldError(form.link, /Enter one link that starts with https:\/\//);
    // What was typed stays put.
    await expect(form.title).toHaveValue("Test show");
  });

  test("a valid entry gets the honest answer that the database is not connected", async ({ page }) => {
    const form = fields(page);
    await form.title.fill("Test show");
    await form.startsOn.fill("2027-03-14");
    await form.link.fill("https://example.com/card-show");
    await form.published.check();

    const answered = page.waitForResponse((response) => response.request().method() === "POST");
    await form.save.click();
    await answered;

    const alert = page.getByRole("main").getByRole("alert");
    await expect(alert).toContainText("Nothing was saved");
    await expect(alert).toContainText(NOT_CONNECTED);
    await expect(form.title).toHaveValue("Test show");
    await expect(form.published).toBeChecked();
    await expect(page).toHaveURL(/\/admin\/schedule\/new$/);
  });
});

test.describe("hold to delete", () => {
  function holdButton(page: Page) {
    return page.getByRole("button", { name: "Hold to delete for good" });
  }

  test.beforeEach(async ({ page }) => {
    await gotoAdmin(page, `/admin/schedule/${SAMPLE.publishedEvent}`);
    await waitForAdminData(page);
  });

  test("a quick click deletes nothing and explains that the button has to be held", async ({ page }) => {
    const posts = countPosts(page);
    const button = holdButton(page);
    await expect(button).toHaveAccessibleDescription(/Press and hold for 1\.5 seconds\./);

    await button.click();
    await expect(page.getByRole("status").filter({ hasText: "Let go too soon, so nothing happened." })).toHaveCount(1);
    // Give a stray submit time to show up, then check none did.
    await page.waitForTimeout(500);
    expect(posts.count).toBe(0);
    await expect(page).toHaveURL(new RegExp(`/admin/schedule/${SAMPLE.publishedEvent}$`));
  });

  test("a short key press deletes nothing either", async ({ page }) => {
    const posts = countPosts(page);
    await holdButton(page).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    await page.waitForTimeout(500);
    expect(posts.count).toBe(0);
  });

  test("holding for the full time sends the delete, which the preview refuses honestly", async ({ page }) => {
    const button = holdButton(page);
    await button.scrollIntoViewIfNeeded();
    const box = (await button.boundingBox())!;
    const answered = page.waitForResponse((response) => response.request().method() === "POST");

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(1900);
    await page.mouse.up();
    await answered;

    await expect(page.getByRole("main").getByRole("alert")).toContainText(NOT_CONNECTED);
    await expect(page).toHaveURL(new RegExp(`/admin/schedule/${SAMPLE.publishedEvent}$`));
  });

  test("holding Enter for the full time works from the keyboard", async ({ page }) => {
    await holdButton(page).focus();
    const answered = page.waitForResponse((response) => response.request().method() === "POST");
    await page.keyboard.down("Enter");
    await page.waitForTimeout(1900);
    await page.keyboard.up("Enter");
    await answered;
    await expect(page.getByRole("main").getByRole("alert")).toContainText(NOT_CONNECTED);
  });

  test("people who cannot hold can confirm in two steps, and Cancel backs out", async ({ page }) => {
    const posts = countPosts(page);
    const twoSteps = page.getByRole("button", { name: "Cannot hold? Confirm in two steps" });

    await twoSteps.click();
    const question = page.getByRole("group", { name: "Delete this schedule entry for good?" });
    await expect(question).toBeVisible();
    // The safe answer has the focus.
    await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(question).toHaveCount(0);
    await expect(twoSteps).toBeFocused();
    expect(posts.count).toBe(0);

    await twoSteps.click();
    const answered = page.waitForResponse((response) => response.request().method() === "POST");
    await question.getByRole("button", { name: "Yes, delete for good" }).click();
    await answered;
    await expect(page.getByRole("main").getByRole("alert")).toContainText(NOT_CONNECTED);
  });
});
