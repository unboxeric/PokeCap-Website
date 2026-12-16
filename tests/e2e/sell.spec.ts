import type { Page } from "@playwright/test";
import { siteConfig } from "../../src/config/site";
import { PAYOUT_OPTIONS } from "../../src/lib/forms/options";
import {
  expect,
  expectFieldError,
  expectHoneypotHidden,
  fillPastMaxLength,
  formWith,
  honeypot,
  mainAlert,
  submitAndWait,
  test,
  uniqueIp,
} from "./support/fixtures";

/** Selling cards: the main thing a visitor does on the site. Runs in demo mode, so nothing is ever saved. */

const VALID = {
  name: "Test Seller",
  email: "seller@example.com",
  type: "Graded cards",
  count: "250",
  description: "A binder of holos from 2016 to 2019, mostly near mint.",
  photos: "https://photos.example.com/my-album",
  // The ways to be paid come from src/config/site.ts; pick one that is not the default, to prove the choice is kept.
  payout: PAYOUT_OPTIONS[PAYOUT_OPTIONS.length - 1].label,
};

function fields(page: Page) {
  return {
    name: page.getByLabel("Your name"),
    email: page.getByLabel("Email address"),
    type: page.getByLabel("What would you like to sell?"),
    count: page.getByLabel("Roughly how many cards or items?"),
    description: page.getByLabel("Tell us about the cards"),
    photos: page.getByLabel("Link to photos"),
    payout: page.getByLabel("How would you prefer to be paid?"),
    send: page.getByRole("button", { name: "Send request" }),
  };
}

async function fillValid(page: Page) {
  const form = fields(page);
  await form.name.fill(VALID.name);
  await form.email.fill(VALID.email);
  await form.type.selectOption({ label: VALID.type });
  await form.count.fill(VALID.count);
  await form.description.fill(VALID.description);
  await form.photos.fill(VALID.photos);
  await form.payout.selectOption({ label: VALID.payout });
  return form;
}

async function expectStillFilledIn(page: Page) {
  const form = fields(page);
  await expect(form.name).toHaveValue(VALID.name);
  await expect(form.email).toHaveValue(VALID.email);
  await expect(form.type.locator("option:checked")).toHaveText(VALID.type);
  await expect(form.count).toHaveValue(VALID.count);
  await expect(form.description).toHaveValue(VALID.description);
  await expect(form.photos).toHaveValue(VALID.photos);
  await expect(form.payout.locator("option:checked")).toHaveText(VALID.payout);
}

/** The honest answer in demo mode: not sent, and here is the email address to use instead. */
async function expectNotConnected(page: Page) {
  const alert = mainAlert(page);
  await expect(alert).toContainText("This was not sent");
  await expect(alert).toContainText("not connected yet, so your request was not sent");
  // The same address as the notice above the form, as a real email link.
  const address = await formWith(page, "Send request").getByRole("note").getByRole("link").getAttribute("href");
  expect(address).toMatch(/^mailto:.+@.+/);
  // The business's own address from src/config/site.ts, readable as text too.
  expect(address).toContain(siteConfig.contact.email);
  await expect(alert).toContainText(siteConfig.contact.email);
  await expect(alert.getByRole("link")).toHaveAttribute("href", address!);
  await expect(page.getByRole("main").getByRole("status").filter({ hasText: "Request sent" })).toHaveCount(0);
}

test.describe("selling cards", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sell");
  });

  test("says up front that the form is not connected, with the email address", async ({ page }) => {
    const notice = formWith(page, "Send request")
      .getByRole("note")
      .filter({ hasText: "This form is not connected yet" });
    await expect(notice).toBeVisible();
    await expect(notice.getByRole("link")).toHaveAttribute("href", /^mailto:/);
    await expect(notice).toContainText(siteConfig.contact.email);
  });

  test("an empty submit lists each problem, moves focus to the list and ties each message to its field", async ({
    page,
  }) => {
    const form = fields(page);
    await form.send.click();

    const alert = mainAlert(page);
    await expect(alert.getByRole("heading")).toContainText("need another look");
    // Focus lands on the summary, so a keyboard or screen reader user hears it straight away.
    await expect(
      formWith(page, "Send request")
        .locator("div[tabindex='-1']")
        .filter({ has: page.getByRole("alert") }),
    ).toBeFocused();

    await expectFieldError(form.name, /Enter your name\./);
    await expectFieldError(form.email, /Enter your email address\./);
    await expectFieldError(form.count, /Enter roughly how many cards or items you have/);
    await expectFieldError(form.description, /Tell us a little about what you have\./);
    // The optional link is not complained about.
    await expect(form.photos).not.toHaveAttribute("aria-invalid", "true");

    // Each line of the summary takes you to its field.
    await alert.getByRole("link", { name: "Enter your email address." }).click();
    await expect(form.email).toBeFocused();
  });

  test("a valid request gets the honest not-connected answer and keeps what was typed", async ({ page }) => {
    const form = await fillValid(page);
    await submitAndWait(page, form.send);

    await expectNotConnected(page);
    await expectStillFilledIn(page);
  });

  test("text that is too long and a photo link that is not https are refused", async ({ page }) => {
    const form = await fillValid(page);
    await form.description.fill("a".repeat(4001));
    await form.photos.fill("http://photos.example.com/my-album");
    await form.send.click();

    await expectFieldError(form.description, /Description must be 4,000 characters or fewer\./);
    await expectFieldError(form.photos, /Enter one link that starts with https:\/\//);
    await expect(mainAlert(page).getByRole("heading")).toHaveText("2 fields need another look");

    // Other schemes that could do harm when the owner clicks them are refused too.
    await form.description.fill(VALID.description);
    await form.photos.fill("javascript://photos.example.com/%0Aalert(1)");
    await form.send.click();
    await expectFieldError(form.photos, /Enter one link that starts with https:\/\//);
    await expect(mainAlert(page).getByRole("heading")).toHaveText("One field needs another look");
  });

  test("a count that is not a whole number is refused", async ({ page }) => {
    const form = await fillValid(page);
    await form.count.fill("lots");
    await form.send.click();
    await expectFieldError(form.count, /Enter a whole number, like 250\./);
  });

  test("the spam trap is out of the way of people, and a script that fills it gets the usual thank-you", async ({
    page,
  }) => {
    await expectHoneypotHidden(page);
    const trap = honeypot(page);

    const form = await fillValid(page);
    await trap.fill("https://spam.example.com", { force: true });
    await submitAndWait(page, form.send);

    // Looks exactly like a real success, so the script learns nothing.
    const result = page.getByRole("main").getByRole("status").filter({ hasText: "Request sent" });
    await expect(result).toContainText("Thanks, we have your request.");
    await expect(result).toBeFocused();
    await expect(mainAlert(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Tell us about more cards" })).toBeVisible();
  });

  test("the sixth submit from one address inside ten minutes is turned away, while another address still gets through", async ({
    page,
    context,
  }) => {
    test.slow();
    // An address of its own, used by no other test, so this test's five submits only count against itself.
    await context.setExtraHTTPHeaders({ "x-real-ip": uniqueIp() });
    const form = await fillValid(page);

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await submitAndWait(page, form.send);
      await expect(mainAlert(page), `submit ${attempt}`).toContainText("not connected yet");
    }

    await submitAndWait(page, form.send);
    const alert = mainAlert(page);
    await expect(alert).toContainText("That was a lot of tries in a short time.");
    await expect(alert).not.toContainText("not connected yet");
    // Nothing typed is lost while waiting.
    await expectStillFilledIn(page);

    // The limit is per address: a different visitor is not affected.
    await context.setExtraHTTPHeaders({ "x-real-ip": uniqueIp() });
    await submitAndWait(page, form.send);
    await expect(alert).toContainText("not connected yet");
  });
});

test.describe("selling cards with JavaScript switched off", () => {
  test.use({ javaScriptEnabled: false });

  test.beforeEach(async ({ page }) => {
    await page.goto("/sell");
  });

  test("an empty submit comes back with each problem tied to its field", async ({ page }) => {
    const form = fields(page);
    await form.send.click();

    const alert = mainAlert(page);
    await expect(alert.getByRole("heading")).toContainText("need another look");
    await expectFieldError(form.name, /Enter your name\./);
    await expectFieldError(form.email, /Enter your email address\./);
    await expectFieldError(form.count, /Enter roughly how many cards or items you have/);
    await expectFieldError(form.description, /Tell us a little about what you have\./);
    // The summary links are plain #links to the fields, which work without scripts.
    await expect(alert.getByRole("link", { name: "Enter your name." })).toHaveAttribute("href", "#sell-name");
    await expect(page.locator("#sell-name")).toHaveCount(1);
  });

  test("a valid request gets the honest not-connected answer and keeps what was typed", async ({ page }) => {
    const form = await fillValid(page);
    await form.send.click();

    await expectNotConnected(page);
    await expectStillFilledIn(page);
  });

  test("the server itself refuses text that is too long and a link that is not https", async ({ page }) => {
    const form = await fillValid(page);
    // Past the browser's own maxlength, as a script posting straight to the server would be.
    await fillPastMaxLength(form.name, "n".repeat(121));
    await form.description.fill("a".repeat(4001));
    await form.photos.fill("http://photos.example.com/my-album");
    await form.send.click();

    await expectFieldError(form.name, /Name must be 120 characters or fewer\./);
    await expectFieldError(form.description, /Description must be 4,000 characters or fewer\./);
    await expectFieldError(form.photos, /Enter one link that starts with https:\/\//);
    // What was typed comes back, so it can be corrected rather than retyped.
    await expect(form.email).toHaveValue(VALID.email);
    await expect(form.description).toHaveValue("a".repeat(4001));
  });

  test("a filled spam trap gets the usual thank-you", async ({ page }) => {
    const form = await fillValid(page);
    await honeypot(page).fill("https://spam.example.com", { force: true });
    await form.send.click();

    const result = page.getByRole("main").getByRole("status").filter({ hasText: "Request sent" });
    await expect(result).toContainText("Thanks, we have your request.");
    await expect(mainAlert(page)).toHaveCount(0);
  });
});
