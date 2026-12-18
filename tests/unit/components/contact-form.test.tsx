import { act, render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ContactForm } from "@/components/forms/contact-form";
import { siteConfig } from "@/config/site";
import { HONEYPOT_FIELD } from "@/lib/forms/form-data";
import { formError, formInvalid, formSuccess, type FormState } from "@/lib/forms/form-state";
import { deferred } from "./helpers";

// The real server action needs a server (rate limiting, the database). Its replies are played by the test.
const { submitContact, track } = vi.hoisted(() => ({
  submitContact: vi.fn<(previous: unknown, formData: FormData) => Promise<unknown>>(),
  track: vi.fn(),
}));
vi.mock("@/lib/forms/actions", () => ({ submitContact, submitSellRequest: vi.fn() }));
vi.mock("@/lib/analytics/track", () => ({ track }));

const email = siteConfig.contact.email;

const typed = {
  name: "Misty Waterflower",
  email: "misty@example.com",
  topic: "show",
  message: "Will you be at the spring show?",
};

/** The form's four fields, found the way a visitor finds them: by their labels. */
function fields() {
  return {
    name: screen.getByRole("textbox", { name: "Your name" }),
    email: screen.getByRole("textbox", { name: "Email address" }),
    topic: screen.getByRole("combobox", { name: "What is it about?" }),
    message: screen.getByRole("textbox", { name: "Your message" }),
  };
}

async function fillIn(user: UserEvent) {
  const form = fields();
  await user.type(form.name, typed.name);
  await user.type(form.email, typed.email);
  await user.selectOptions(form.topic, typed.topic);
  await user.type(form.message, typed.message);
  return form;
}

const send = (user: UserEvent) => user.click(screen.getByRole("button", { name: "Send message" }));

/** What the server would echo back with a refusal: the values it was sent. */
function echo(formData: FormData) {
  return Object.fromEntries(Object.keys(typed).map((name) => [name, String(formData.get(name) ?? "")]));
}

function replyWith(reply: (formData: FormData) => FormState) {
  // A new object for every reply, as a real server action gives.
  submitContact.mockImplementation(async (_previous, formData) => reply(formData));
}

beforeEach(() => {
  submitContact.mockReset();
  track.mockReset();
});

describe("the contact form before anything is sent", () => {
  it("labels every field, marks them all as needed and explains what the email is for", () => {
    render(<ContactForm connected />);

    const form = fields();
    for (const control of Object.values(form)) {
      expect(control).toBeRequired();
      expect(control).not.toHaveAttribute("aria-invalid");
    }
    expect(form.email).toHaveAccessibleDescription("We only use it to reply to you.");
    expect(form.message).toHaveAccessibleDescription("Up to 4,000 characters.");
    expect(form.topic).toHaveValue("general");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says nothing about being disconnected when it is connected", () => {
    render(<ContactForm connected />);

    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it("warns up front, with the email address, when it is not connected yet", () => {
    render(<ContactForm connected={false} />);

    const notice = screen.getByRole("note");
    expect(notice).toHaveTextContent("This form is not connected yet.");
    expect(notice).toHaveTextContent("your message will not reach us");
    expect(within(notice).getByRole("link", { name: email })).toHaveAttribute("href", `mailto:${email}`);
  });
});

describe("the spam trap in the contact form", () => {
  it("cannot be found by assistive technology", () => {
    render(<ContactForm connected />);

    expect(screen.queryByRole("textbox", { name: /leave this field empty/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole("textbox")).toHaveLength(3);

    // It is still in the page, for scripts to fall into.
    const trap = screen.getByLabelText("Leave this field empty");
    expect(trap).toHaveAttribute("name", HONEYPOT_FIELD);
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(trap).toHaveAttribute("autocomplete", "off");
  });

  it("is skipped by the Tab key", async () => {
    const user = userEvent.setup();
    render(<ContactForm connected />);
    const trap = screen.getByLabelText("Leave this field empty");
    const button = screen.getByRole("button", { name: "Send message" });

    const stops: Element[] = [];
    for (let presses = 0; presses < 12 && document.activeElement !== button; presses += 1) {
      await user.tab();
      if (document.activeElement) stops.push(document.activeElement);
    }

    const form = fields();
    expect(stops).toEqual([form.name, form.email, form.topic, form.message, button]);
    expect(stops).not.toContain(trap);
  });

  it("is sent empty when a person fills in the form", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks."));
    render(<ContactForm connected />);

    await fillIn(user);
    await send(user);

    await screen.findByRole("heading", { name: "Message sent" });
    const formData = submitContact.mock.calls[0][1];
    expect(formData.get(HONEYPOT_FIELD)).toBe("");
  });
});

describe("slips the contact form catches in the browser", () => {
  it("lists what is missing, marks each field and does not bother the server", async () => {
    const user = userEvent.setup();
    render(<ContactForm connected />);

    await send(user);

    const summary = screen.getByRole("alert");
    expect(within(summary).getByRole("heading", { name: "3 fields need another look" })).toBeInTheDocument();
    expect(
      within(summary)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Enter your name.", "Enter your email address.", "Enter your message."]);

    const form = fields();
    expect(form.name).toHaveAttribute("aria-invalid", "true");
    expect(form.name).toHaveAccessibleDescription("Enter your name.");
    expect(form.email).toHaveAttribute("aria-invalid", "true");
    expect(form.email).toHaveAccessibleDescription("We only use it to reply to you. Enter your email address.");
    expect(form.message).toHaveAttribute("aria-invalid", "true");
    expect(form.message).toHaveAccessibleDescription("Up to 4,000 characters. Enter your message.");
    // The topic already has a choice, so it is left alone.
    expect(form.topic).not.toHaveAttribute("aria-invalid");

    expect(submitContact).not.toHaveBeenCalled();
  });

  it("gives every link in the summary a 44px tall target", async () => {
    const user = userEvent.setup();
    render(<ContactForm connected />);

    await send(user);

    // jsdom cannot measure, so this checks the class that sets the height (min-h-11 is 2.75rem, 44px).
    for (const link of within(screen.getByRole("alert")).getAllByRole("link")) {
      expect(link).toHaveClass("min-h-11");
    }
  });

  it("moves keyboard focus to the summary so the problem is where the visitor is", async () => {
    const user = userEvent.setup();
    render(<ContactForm connected />);

    await send(user);

    expect(document.activeElement).toContainElement(screen.getByRole("alert"));
  });

  it("takes the visitor from a problem in the summary to its field", async () => {
    const user = userEvent.setup();
    render(<ContactForm connected />);
    await send(user);

    await user.click(screen.getByRole("link", { name: "Enter your message." }));

    expect(fields().message).toHaveFocus();
  });

  it("says one field when only one is wrong, and keeps what was typed", async () => {
    const user = userEvent.setup();
    render(<ContactForm connected />);
    const form = fields();
    await user.type(form.name, typed.name);
    await user.type(form.email, "misty-at-example");
    await user.type(form.message, typed.message);

    await send(user);

    const summary = screen.getByRole("alert");
    expect(within(summary).getByRole("heading", { name: "One field needs another look" })).toBeInTheDocument();
    expect(fields().email).toHaveAccessibleDescription(
      "We only use it to reply to you. Enter an email address like name@example.com.",
    );
    expect(fields().name).toHaveValue(typed.name);
    expect(fields().email).toHaveValue("misty-at-example");
    expect(fields().message).toHaveValue(typed.message);
    expect(submitContact).not.toHaveBeenCalled();
  });

  it("clears the errors and sends once the slips are fixed", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks."));
    render(<ContactForm connected />);
    await send(user);
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await fillIn(user);
    await send(user);

    expect(await screen.findByRole("heading", { name: "Message sent" })).toBeInTheDocument();
    expect(submitContact).toHaveBeenCalledTimes(1);
  });
});

describe("what the contact form sends", () => {
  it("sends exactly what the visitor typed, once", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks."));
    render(<ContactForm connected />);

    await fillIn(user);
    await send(user);
    await screen.findByRole("heading", { name: "Message sent" });

    expect(submitContact).toHaveBeenCalledTimes(1);
    expect(echo(submitContact.mock.calls[0][1])).toEqual(typed);
  });

  it("can be sent with the Enter key from a field", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks."));
    render(<ContactForm connected />);
    const form = await fillIn(user);

    await user.click(form.name);
    await user.keyboard("{Enter}");

    expect(await screen.findByRole("heading", { name: "Message sent" })).toBeInTheDocument();
  });
});

describe("while the contact form is being sent", () => {
  it("says so on the button and to screen readers, and ignores a second press", async () => {
    const user = userEvent.setup();
    const reply = deferred<FormState>();
    submitContact.mockReturnValue(reply.promise);
    render(<ContactForm connected />);
    await fillIn(user);

    // Nothing is announced before the visitor presses the button.
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    await send(user);

    const busy = await screen.findByRole("button", { name: "Sending" });
    expect(screen.getByRole("status")).toHaveTextContent("Sending your message");
    // Still focusable and readable: it is never disabled.
    expect(busy).toBeEnabled();
    expect(busy).toHaveAttribute("type", "submit");

    await user.click(busy);
    expect(submitContact).toHaveBeenCalledTimes(1);

    await act(async () => reply.resolve(formSuccess("Thanks.")));
    expect(await screen.findByRole("heading", { name: "Message sent" })).toBeInTheDocument();
  });
});

describe("when the server turns the contact form down", () => {
  it("shows each problem next to its field and in the announced summary", async () => {
    const user = userEvent.setup();
    replyWith((formData) =>
      formInvalid(
        { email: "We could not use that address.", message: "This text contains hidden control characters." },
        echo(formData),
      ),
    );
    render(<ContactForm connected />);
    await fillIn(user);

    await send(user);

    const summary = await screen.findByRole("alert");
    expect(within(summary).getByRole("heading", { name: "2 fields need another look" })).toBeInTheDocument();
    expect(within(summary).getByRole("link", { name: "We could not use that address." })).toHaveAttribute(
      "href",
      "#contact-email",
    );
    expect(
      within(summary).getByRole("link", { name: "This text contains hidden control characters." }),
    ).toHaveAttribute("href", "#contact-message");

    const form = fields();
    expect(form.email).toHaveAttribute("aria-invalid", "true");
    expect(form.email).toHaveAccessibleDescription("We only use it to reply to you. We could not use that address.");
    expect(form.message).toHaveAttribute("aria-invalid", "true");
    expect(form.message).toHaveAccessibleDescription(
      "Up to 4,000 characters. This text contains hidden control characters.",
    );
    expect(form.name).not.toHaveAttribute("aria-invalid");
    expect(form.topic).not.toHaveAttribute("aria-invalid");

    expect(document.activeElement).toContainElement(summary);
  });

  it("keeps everything the visitor typed", async () => {
    const user = userEvent.setup();
    replyWith((formData) => formInvalid({ email: "We could not use that address." }, echo(formData)));
    render(<ContactForm connected />);
    await fillIn(user);

    await send(user);
    await screen.findByRole("alert");

    const form = fields();
    expect(form.name).toHaveValue(typed.name);
    expect(form.email).toHaveValue(typed.email);
    expect(form.topic).toHaveValue(typed.topic);
    expect(form.message).toHaveValue(typed.message);
  });

  it("links a summary problem to the field the server named", async () => {
    const user = userEvent.setup();
    replyWith((formData) => formInvalid({ email: "We could not use that address." }, echo(formData)));
    render(<ContactForm connected />);
    await fillIn(user);
    await send(user);

    await user.click(await screen.findByRole("link", { name: "We could not use that address." }));

    expect(fields().email).toHaveFocus();
  });

  it("says honestly that it is not connected yet and offers the email address", async () => {
    const user = userEvent.setup();
    replyWith((formData) =>
      formError(`This form is not connected yet, so your message was not sent. Please email us at ${email} instead.`, {
        code: "not_connected",
        values: echo(formData),
      }),
    );
    render(<ContactForm connected={false} />);
    await fillIn(user);

    await send(user);

    const summary = await screen.findByRole("alert");
    expect(within(summary).getByRole("heading", { name: "This was not sent" })).toBeInTheDocument();
    expect(summary).toHaveTextContent(
      `This form is not connected yet, so your message was not sent. Please email us at ${email} instead.`,
    );
    expect(within(summary).getByRole("link", { name: email })).toHaveAttribute("href", `mailto:${email}`);
    expect(document.activeElement).toContainElement(summary);

    // Nothing was saved, so nothing is claimed, and the message is still there to copy into an email.
    expect(screen.queryByRole("heading", { name: "Message sent" })).not.toBeInTheDocument();
    expect(fields().message).toHaveValue(typed.message);
    expect(fields().name).not.toHaveAttribute("aria-invalid");
  });

  it("shows a refusal as words, never as markup", async () => {
    const user = userEvent.setup();
    replyWith((formData) => formError('<img src="x" alt="planted">Too many tries.', { values: echo(formData) }));
    render(<ContactForm connected />);
    await fillIn(user);

    await send(user);

    const summary = await screen.findByRole("alert");
    expect(summary).toHaveTextContent('<img src="x" alt="planted">Too many tries.');
    expect(screen.queryByRole("img", { name: "planted" })).not.toBeInTheDocument();
  });

  it("shows a new answer after the visitor tries again", async () => {
    const user = userEvent.setup();
    replyWith((formData) => formError("That was a lot of tries in a short time.", { values: echo(formData) }));
    render(<ContactForm connected />);
    await fillIn(user);
    await send(user);
    expect(await screen.findByRole("alert")).toHaveTextContent("That was a lot of tries in a short time.");

    replyWith(() => formSuccess("Thanks, your message is with us."));
    await send(user);

    expect(await screen.findByRole("heading", { name: "Message sent" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(submitContact).toHaveBeenCalledTimes(2);
  });
});

describe("when the contact form goes through", () => {
  it("replaces the form with an announced thank-you and puts focus on it", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks, your message is with us."));
    render(<ContactForm connected />);
    await fillIn(user);

    await send(user);

    const result = await screen.findByRole("status");
    expect(within(result).getByRole("heading", { name: "Message sent" })).toBeInTheDocument();
    expect(result).toHaveTextContent("Thanks, your message is with us.");
    expect(result).toHaveFocus();

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send message" })).not.toBeInTheDocument();
  });

  it("offers a fresh, empty form and starts the visitor in its first field", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks."));
    render(<ContactForm connected />);
    await fillIn(user);
    await send(user);

    await user.click(await screen.findByRole("button", { name: "Send another message" }));

    const form = fields();
    expect(form.name).toHaveFocus();
    expect(form.name).toHaveValue("");
    expect(form.email).toHaveValue("");
    expect(form.topic).toHaveValue("general");
    expect(form.message).toHaveValue("");
    expect(screen.queryByRole("heading", { name: "Message sent" })).not.toBeInTheDocument();
  });

  it("tells analytics the topic only, never what the visitor wrote", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks."));
    render(<ContactForm connected />);
    await fillIn(user);

    await send(user);
    await screen.findByRole("heading", { name: "Message sent" });

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("contact_submitted", { topic: "show" });
    const reported = JSON.stringify(track.mock.calls);
    expect(reported).not.toContain(typed.name);
    expect(reported).not.toContain(typed.email);
    expect(reported).not.toContain(typed.message);
  });

  it("reports nothing to analytics when the send fails", async () => {
    const user = userEvent.setup();
    replyWith((formData) => formError("Something went wrong on our side.", { code: "failed", values: echo(formData) }));
    render(<ContactForm connected />);
    await fillIn(user);

    await send(user);
    await screen.findByRole("alert");

    expect(track).not.toHaveBeenCalled();
  });
});
