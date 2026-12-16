import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Locator, type Page } from "@playwright/test";

/**
 * Shared pieces for the browser tests.
 *
 * The public forms allow 5 submits per 10 minutes per client address, and in
 * demo mode the count lives in the dev server's memory, keyed on the
 * `x-real-ip` header. So every test gets an address of its own (and a new one
 * on every run), otherwise tests would use up each other's allowance.
 */

/** A fresh address from the IPv6 documentation range (2001:db8::/32, RFC 3849). Never a real visitor. */
export function uniqueIp(): string {
  const hex = randomBytes(6).toString("hex");
  return `2001:db8:${hex.slice(0, 4)}:${hex.slice(4, 8)}::${hex.slice(8, 12)}`;
}

export const test = base.extend({
  // Applies to every request the page makes, including form posts and server actions.
  // (Playwright calls the second argument `use`; it is named `provide` here so the React hooks lint rule leaves it be.)
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ "x-real-ip": uniqueIp() });
  },
});

export { expect };

export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Runs axe and returns one readable line per failure, so a failing test says what and where. */
export async function axeViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

/** How many pixels the page is wider than the window. 0 or less means no sideways scroll. */
export function sidewaysOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

/** True for the layouts that show the menu button instead of the header links (below Tailwind's lg). */
export function isNarrow(page: Page): boolean {
  return (page.viewportSize()?.width ?? 1280) < 1024;
}

/**
 * The form that holds the given submit button. Scoping to it keeps the tests
 * away from the page copy around the form, which is being redesigned, and from
 * Next.js's own route announcer (an empty role="alert" at the end of <body>).
 */
export function formWith(page: Page, submitLabel: string): Locator {
  return page.locator("form").filter({ has: page.getByRole("button", { name: submitLabel, exact: true }) });
}

/** The page's alerts, minus Next.js's route announcer, which sits outside <main>. */
export function mainAlert(page: Page): Locator {
  return page.getByRole("main").getByRole("alert");
}

/**
 * Types past the browser's own maxlength, as a script posting straight to the
 * server would. (fill() respects maxlength, so the attribute goes first.)
 * Works with JavaScript switched off: Playwright's own scripts still run.
 */
export async function fillPastMaxLength(field: Locator, value: string): Promise<void> {
  await field.evaluate((element) => element.removeAttribute("maxlength"));
  await field.fill(value);
}

/** The spam trap. People never see it; a script that fills in every input does. */
export function honeypot(page: Page): Locator {
  return page.locator('input[name="website"]');
}

/** Waits for the POST a form submit makes (a server action with JavaScript, a plain form post without). */
export async function submitAndWait(page: Page, button: Locator): Promise<void> {
  const answered = page.waitForResponse(
    (response) => response.request().method() === "POST" && response.url().startsWith(new URL(page.url()).origin),
  );
  await button.click();
  await answered;
}

/**
 * Checks that a field is marked as wrong in a way assistive technology can
 * follow: aria-invalid, and the message is the field's description.
 */
export async function expectFieldError(field: Locator, message: string | RegExp): Promise<void> {
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription(message);
}

/** Ids of the made-up rows the admin preview shows (src/lib/schedule/sample.ts and src/lib/admin/sample.ts). */
export const SAMPLE = {
  publishedEvent: "00000000-0000-4000-8000-000000000001",
  sellRequestHttps: "00000000-0000-4000-8000-100000000001",
  sellRequestHttp: "00000000-0000-4000-8000-100000000005",
  message: "00000000-0000-4000-8000-200000000001",
} as const;

/** Opens an admin page and waits until the sign-in check has let the page through. */
export async function gotoAdmin(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Admin" })).toBeVisible();
}

/**
 * Console errors that only `next dev` produces and a production build never
 * does. Keep this list short and specific: anything else is a real failure.
 *
 * - Vercel Web Analytics loads its debug script from va.vercel-scripts.com
 *   under `next dev`, which the site's own Content-Security-Policy blocks. In
 *   production it loads /_vercel/insights/script.js from the site itself.
 */
const DEV_ONLY_NOISE: readonly RegExp[] = [/va\.vercel-scripts\.com\/v1\/script\.debug\.js/];

/**
 * Collects console errors and uncaught exceptions from the moment it is
 * called. A broken script, a hydration mismatch or an image that failed to
 * load all show up here. Call it before page.goto().
 */
export function watchPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (DEV_ONLY_NOISE.some((pattern) => pattern.test(text))) return;
    errors.push(`console: ${text}`);
  });
  page.on("pageerror", (error) => errors.push(`uncaught: ${error.message}`));
  return errors;
}

/**
 * Waits until what is in the window has finished arriving: web fonts, the
 * images inside the window (lazy ones further down are left alone) and every
 * CSS or Web Animations animation that has an end. Endless ones (a looping
 * shimmer) are left running; `runningAnimations` reports those.
 */
export async function waitForSettledView(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const inView = (element: Element) => {
            const box = element.getBoundingClientRect();
            return box.bottom > 0 && box.top < window.innerHeight && box.width > 0 && box.height > 0;
          };
          const loadingImages = [...document.images].filter((image) => inView(image) && !image.complete).length;
          const finiteAnimations = document
            .getAnimations()
            .filter(
              (animation) =>
                animation.playState === "running" &&
                Number.isFinite(animation.effect?.getComputedTiming().endTime ?? Infinity),
            ).length;
          return loadingImages + finiteAnimations;
        }),
      { message: "images still loading or animations still running", timeout: 15_000 },
    )
    .toBe(0);
}

/** A short description of each CSS or Web Animations animation still running, for a readable failure. */
export function runningAnimations(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) => animation.playState === "running")
      .map((animation) => {
        const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
        const where = target ? `${target.tagName.toLowerCase()}.${[...target.classList].join(".")}` : "?";
        const name = animation instanceof CSSAnimation ? animation.animationName : animation.id || "animation";
        return `${name} on ${where}`;
      }),
  );
}

/** Videos that are playing right now. */
export function playingVideos(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll("video")]
      .filter((video) => !video.paused && !video.ended)
      .map((video) => video.currentSrc || video.getAttribute("aria-label") || "video"),
  );
}

/**
 * Checks the spam trap is out of a person's way: no bigger than a pixel (or
 * off screen), skipped by the Tab key and hidden from screen readers. It is
 * deliberately not display:none, because many bots skip those.
 */
export async function expectHoneypotHidden(page: Page): Promise<void> {
  const trap = honeypot(page);
  await expect(trap).toHaveCount(1);
  await expect(trap).toHaveAttribute("tabindex", "-1");
  await expect(page.getByRole("textbox", { name: "Leave this field empty" })).toHaveCount(0);
  const sight = await trap.evaluate((input) => {
    // The trap sits inside a wrapper that is hidden from screen readers and clipped to a single pixel.
    const wrapper = input.closest('[aria-hidden="true"]');
    const box = (wrapper ?? input).getBoundingClientRect();
    const offScreen = box.right <= 0 || box.bottom <= 0 || box.left >= innerWidth;
    return { tiny: box.width <= 1 && box.height <= 1, offScreen, ariaHidden: Boolean(wrapper) };
  });
  expect(sight.tiny || sight.offScreen, "the spam trap can be seen").toBe(true);
  expect(sight.ariaHidden, "the spam trap is not hidden from screen readers").toBe(true);
}
