import type { Page } from "@playwright/test";
import { siteConfig } from "../../src/config/site";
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
} from "./support/fixtures";

/** The contact form. Same promises as the sell form: clear errors, an honest answer, nothing typed is lost. */

const VALID = {
  name: "Test Visitor",
  email: "visitor@example.com",
  topic: "An upcoming show",
  message: "Will you have a table at the next show?\nI would like to bring a binder.",
};

const TOPICS = [
  "A general question",
  "Selling cards to PokeCap",
  "Buying cards from us",
  "An upcoming show",
  "Arranging a meetup",
  "Something else",
];

function fields(page: Page) {
  return {
    name: page.getByLabel("Your name"),
    email: page.getByLabel("Email address"),
    topic: page.getByLabel("What is it about?"),
    message: page.getByLabel("Your message"),
    send: page.getByRole("button", { name: "Send message" }),
  };
}

async function fillValid(page: Page) {
  const form = fields(page);
  await form.name.fill(VALID.name);
  await form.email.fill(VALID.email);
  await form.topic.selectOption({ label: VALID.topic });
  await form.message.fill(VALID.message);
  return form;
}

async function expectStillFilledIn(page: Page) {
  const form = fields(page);
  await expect(form.name).toHaveValue(VALID.name);
  await expect(form.email).toHaveValue(VALID.email);
  await expect(form.topic.locator("option:checked")).toHaveText(VALID.topic);
  await expect(form.message).toHaveValue(VALID.message);
}

async function expectNotConnected(page: Page) {
  const alert = mainAlert(page);
  await expect(alert).toContainText("This was not sent");
  await expect(alert).toContainText("not connected yet, so your message was not sent");
  const address = await formWith(page, "Send message")
    .getByRole("note")
    .filter({ hasText: "This form is not connected yet" })
    .getByRole("link")
    .getAttribute("href");
  expect(address).toMatch(/^mailto:.+@.+/);
  // The business's own address from src/config/site.ts, readable as text too.
  expect(address).toContain(siteConfig.contact.email);
  await expect(alert).toContainText(siteConfig.contact.email);
  await expect(alert.getByRole("link")).toHaveAttribute("href", address!);
  await expect(page.getByRole("main").getByRole("status").filter({ hasText: "Message sent" })).toHaveCount(0);
}

test.describe("contact form", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/contact");
  });

  test("says up front that the form is not connected, with the email address", async ({ page }) => {
    const notice = formWith(page, "Send message")
      .getByRole("note")
      .filter({ hasText: "This form is not connected yet" });
    await expect(notice).toBeVisible();
    await expect(notice.getByRole("link")).toHaveAttribute("href", /^mailto:/);
    await expect(notice).toContainText(siteConfig.contact.email);
  });

  test("the spam trap is hidden from people, the keyboard and screen readers", async ({ page }) => {
    await expectHoneypotHidden(page);
    const trap = honeypot(page);
    // Tabbing through the whole form never lands on it.
    await fields(page).name.focus();
    for (let step = 0; step < 8; step += 1) {
      await page.keyboard.press("Tab");
      expect(await trap.evaluate((input) => input === document.activeElement)).toBe(false);
    }
  });

  test("offers every topic, including buying from us and a meetup, starting on a general question", async ({
    page,
  }) => {
    const { topic } = fields(page);
    await expect(topic.getByRole("option")).toHaveText(TOPICS);
    await expect(topic.locator("option:checked")).toHaveText("A general question");
  });

  test("an empty submit lists each problem, moves focus to the list and ties each message to its field", async ({
    page,
  }) => {
    const form = fields(page);
    await form.send.click();

    const alert = mainAlert(page);
    await expect(alert.getByRole("heading")).toHaveText("3 fields need another look");
    await expect(
      formWith(page, "Send message")
        .locator("div[tabindex='-1']")
        .filter({ has: page.getByRole("alert") }),
    ).toBeFocused();

    await expectFieldError(form.name, /Enter your name\./);
    await expectFieldError(form.email, /Enter your email address\./);
    await expectFieldError(form.message, /Enter your message\./);
    await expect(form.topic).not.toHaveAttribute("aria-invalid", "true");

    await alert.getByRole("link", { name: "Enter your message." }).click();
    await expect(form.message).toBeFocused();
  });

  test("an email address that is not one is refused", async ({ page }) => {
    const form = await fillValid(page);
    await form.email.fill("visitor at example");
    await form.send.click();
    await expectFieldError(form.email, /Enter an email address like name@example\.com\./);
  });

  test("a valid message gets the honest not-connected answer and keeps what was typed", async ({ page }) => {
    const form = await fillValid(page);
    await submitAndWait(page, form.send);

    await expectNotConnected(page);
    await expectStillFilledIn(page);
  });

  test("a message that is too long is refused", async ({ page }) => {
    const form = await fillValid(page);
    await form.message.fill("m".repeat(4001));
    await form.send.click();
    await expectFieldError(form.message, /Message must be 4,000 characters or fewer\./);
  });

  test("a script that fills the spam trap gets the usual thank-you", async ({ page }) => {
    const form = await fillValid(page);
    await honeypot(page).fill("spam", { force: true });
    await submitAndWait(page, form.send);

    const result = page.getByRole("main").getByRole("status").filter({ hasText: "Message sent" });
    await expect(result).toContainText("Thanks, your message is with us.");
    await expect(result).toBeFocused();
    await expect(mainAlert(page)).toHaveCount(0);

    // "Send another message" starts a clean form, with the cursor in the first field.
    await page.getByRole("button", { name: "Send another message" }).click();
    await expect(fields(page).name).toBeFocused();
    await expect(fields(page).name).toHaveValue("");
  });
});

test.describe("contact form with JavaScript switched off", () => {
  test.use({ javaScriptEnabled: false });

  test.beforeEach(async ({ page }) => {
    await page.goto("/contact");
  });

  test("an empty submit comes back with each problem tied to its field", async ({ page }) => {
    const form = fields(page);
    await form.send.click();

    await expect(mainAlert(page).getByRole("heading")).toHaveText("3 fields need another look");
    await expectFieldError(form.name, /Enter your name\./);
    await expectFieldError(form.email, /Enter your email address\./);
    await expectFieldError(form.message, /Enter your message\./);
    await expect(mainAlert(page).getByRole("link", { name: "Enter your name." })).toHaveAttribute(
      "href",
      "#contact-name",
    );
  });

  test("a valid message gets the honest not-connected answer and keeps what was typed, topic included", async ({
    page,
  }) => {
    const form = await fillValid(page);
    await form.send.click();

    await expectNotConnected(page);
    await expectStillFilledIn(page);
  });

  test("the server itself refuses text that is too long, and keeps the topic that was chosen", async ({ page }) => {
    const form = await fillValid(page);
    // Past the browser's own maxlength, as a script posting straight to the server would be.
    await fillPastMaxLength(form.name, "n".repeat(121));
    await form.message.fill("m".repeat(4001));
    await form.send.click();

    await expectFieldError(form.name, /Name must be 120 characters or fewer\./);
    await expectFieldError(form.message, /Message must be 4,000 characters or fewer\./);
    await expect(form.topic.locator("option:checked")).toHaveText(VALID.topic);
    await expect(form.email).toHaveValue(VALID.email);
  });

  test("the server itself refuses a topic that is not on the list", async ({ page }) => {
    const form = await fillValid(page);
    // A script can post any value; add one the list does not offer and pick it.
    await form.topic.evaluate((select: HTMLSelectElement) => {
      select.add(new Option("Not a real topic", "not-a-topic", true, true));
    });
    await form.send.click();

    await expectFieldError(form.topic, /Choose what your message is about\./);
    await expect(mainAlert(page).getByRole("heading")).toHaveText("One field needs another look");
    // Only the real topics come back, and nothing typed elsewhere is lost.
    await expect(form.topic.getByRole("option")).toHaveText(TOPICS);
    await expect(form.message).toHaveValue(VALID.message);
  });

  test("a filled spam trap gets the usual thank-you", async ({ page }) => {
    const form = await fillValid(page);
    await honeypot(page).fill("spam", { force: true });
    await form.send.click();

    await expect(page.getByRole("main").getByRole("status").filter({ hasText: "Message sent" })).toContainText(
      "Thanks, your message is with us.",
    );
    await expect(mainAlert(page)).toHaveCount(0);
  });
});
