import { expect, test } from "./support/fixtures";

/**
 * The public vending schedule, as the local admin preview fills it
 * (src/lib/schedule/sample.ts): two published sample events and one draft.
 * Only the schedule list itself is checked; the page copy around it is being
 * redesigned and is left to the page checks in pages.spec.ts.
 */

const PUBLISHED = ["Sample card show (example)", "Sample collectors weekend (example)"];
const DRAFT = "Sample draft entry (example)";

/** "December 2026" for "2026-12-24", the way the list names its months (en-CA, as in src/config/site.ts). */
function monthLabel(isoDay: string): string {
  return new Intl.DateTimeFormat("en-CA", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${isoDay}T00:00:00Z`),
  );
}

test.describe("vending schedule", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/schedule");
  });

  test("lists each published event under the heading of the month it starts in", async ({ page }) => {
    const main = page.getByRole("main");
    for (const title of PUBLISHED) {
      const card = main.getByRole("article", { name: title });
      await expect(card).toBeVisible();
      await expect(card.getByRole("heading", { level: 3, name: title })).toBeVisible();

      const startsOn = await card.locator("time").first().getAttribute("datetime");
      expect(startsOn, title).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const month = monthLabel(startsOn!);
      // The month is a level 2 heading that names the section the card sits in.
      await expect(main.getByRole("heading", { level: 2, name: month })).toBeVisible();
      await expect(main.getByRole("region", { name: month }).getByRole("article", { name: title })).toBeVisible();
    }
  });

  test("lists the events soonest first, without repeating a month", async ({ page }) => {
    // The first <time> on a card is its start date.
    const starts = await page
      .getByRole("main")
      .getByRole("article")
      .evaluateAll((cards) => cards.map((card) => card.querySelector("time")?.getAttribute("datetime") ?? ""));
    expect(starts.length).toBeGreaterThanOrEqual(PUBLISHED.length);
    // YYYY-MM-DD sorts like text.
    expect(starts).toEqual([...starts].sort());

    const months = starts.map(monthLabel);
    const headings = await page.getByRole("main").getByRole("heading", { level: 2 }).allTextContents();
    for (const month of new Set(months)) {
      expect(
        headings.filter((heading) => heading.trim() === month),
        month,
      ).toHaveLength(1);
    }
  });

  test("never shows a draft", async ({ page }) => {
    await expect(page.getByRole("article", { name: PUBLISHED[0] })).toBeVisible();
    await expect(page.getByText(DRAFT)).toHaveCount(0);
    await expect(page.getByText("Drafts are only visible in the admin area.")).toHaveCount(0);
  });

  test("an event link is the organiser's https page, opened safely in a new tab", async ({ page }) => {
    const links = page.getByRole("main").getByRole("article").getByRole("link");
    const count = await links.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      const link = links.nth(index);
      await expect(link).toHaveAttribute("href", /^https:\/\//);
      await expect(link).toHaveAttribute("rel", /noopener/);
      await expect(link).toHaveAttribute("rel", /noreferrer/);
      await expect(link).toHaveAttribute("rel", /nofollow/);
    }
  });
});

test("the home page never shows a draft either", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByText(DRAFT)).toHaveCount(0);
});
