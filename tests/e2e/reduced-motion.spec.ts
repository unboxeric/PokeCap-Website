import type { Page } from "@playwright/test";
import { expect, playingVideos, runningAnimations, test, waitForSettledView } from "./support/fixtures";

/**
 * With "reduce motion" switched on in the operating system, nothing on the
 * page may keep moving: no looping CSS animation, no playing video, no canvas
 * that keeps redrawing. Checked at the top of the page and again half way
 * down, where the scroll-linked sections are.
 */

const PAGES = ["/", "/about", "/sell", "/schedule", "/buy", "/guides", "/credits"] as const;

/** How long to watch for movement. Long enough to catch a slow drift or a looping shimmer. */
const WATCH_MS = 1500;

/**
 * `next dev` draws its own badge in a corner, which flickers while the dev
 * server compiles. It is not part of the site (production has no badge), so
 * it is hidden from the pictures.
 */
const SCREENSHOT = {
  animations: "allow",
  caret: "hide",
  style: "nextjs-portal { display: none !important; }",
} as const;

test.use({ reducedMotion: "reduce" });

async function expectNothingMoves(page: Page, where: string): Promise<void> {
  await waitForSettledView(page);
  expect(await runningAnimations(page), `${where}: animations still running`).toEqual([]);
  expect(await playingVideos(page), `${where}: videos playing`).toEqual([]);

  // Short fades are allowed with reduced motion (motion/react still fades opacity), so first let the
  // picture come to rest: two pictures in a row the same. Something that never rests fails here.
  let previous = await page.screenshot(SCREENSHOT);
  await expect
    .poll(
      async () => {
        const next = await page.screenshot(SCREENSHOT);
        const same = previous.equals(next);
        previous = next;
        return same;
      },
      { message: `${where}: the picture never came to rest`, intervals: [250], timeout: 15_000 },
    )
    .toBe(true);

  // Then watch a while longer: a slow drift, a canvas or a looping effect shows up as a change between two
  // pictures taken a moment apart. The wait here is the observation itself, not a guess at readiness.
  const before = await page.screenshot(SCREENSHOT);
  await page.waitForTimeout(WATCH_MS);
  const after = await page.screenshot(SCREENSHOT);
  expect(before.equals(after), `${where}: the picture changed while nothing was touched`).toBe(true);
}

for (const path of PAGES) {
  test(`${path} holds still with reduced motion`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("load");
    await expectNothingMoves(page, `${path} top`);

    await page.evaluate(() => window.scrollTo(0, Math.floor(document.documentElement.scrollHeight / 2)));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expectNothingMoves(page, `${path} middle`);
  });
}
