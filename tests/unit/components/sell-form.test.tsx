import { act, render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SellForm } from "@/components/forms/sell-form";
import { siteConfig } from "@/config/site";
import { HONEYPOT_FIELD } from "@/lib/forms/form-data";
import { formError, formInvalid, formSuccess, type FormState } from "@/lib/forms/form-state";
import { PAYOUT_OPTIONS } from "@/lib/forms/options";
import { SELL_FIELDS } from "@/lib/forms/schemas";
import { deferred } from "./helpers";

// The real server action needs a server (rate limiting, the database). Its replies are played by the test.
const { submitSellRequest, track } = vi.hoisted(() => ({
  submitSellRequest: vi.fn<(previous: unknown, formData: FormData) => Promise<unknown>>(),
  track: vi.fn(),
}));
vi.mock("@/lib/forms/actions", () => ({ submitSellRequest, submitContact: vi.fn() }));
vi.mock("@/lib/analytics/track", () => ({ track }));

const email = siteConfig.contact.email;
/** A payout choice other than the one the form starts on, whatever the owner has configured. */
const payout = PAYOUT_OPTIONS[1];

const typed = {
  name: "Brock Harrison",
  email: "brock@example.com",
  collection_type: "mixed",
  estimated_count: "1,200",
  description: "Mostly 2016 to 2019 sets, near mint, kept in binders.",
  photo_link: "https://photos.example.com/brock-binders",
  preferred_payout: payout.value,
};

/** The form's seven fields, found the way a visitor finds them: by their labels. */
function fields() {
  return {
    name: screen.getByRole("textbox", { name: "Your name" }),
    email: screen.getByRole("textbox", { name: "Email address" }),
    collectionType: screen.getByRole("combobox", { name: "What would you like to sell?" }),
    count: screen.getByRole("textbox", { name: "Roughly how many cards or items?" }),
    description: screen.getByRole("textbox", { name: "Tell us about the cards" }),
    photoLink: screen.getByRole("textbox", { name: /^Link to photos/ }),
    payout: screen.getByRole("combobox", { name: "How would you prefer to be paid?" }),
  };
}

async function fillIn(user: UserEvent, { photoLink = typed.photo_link }: { photoLink?: string } = {}) {
  const form = fields();
  await user.type(form.name, typed.name);
  await user.type(form.email, typed.email);
  await user.selectOptions(form.collectionType, typed.collection_type);
  await user.type(form.count, typed.estimated_count);
  await user.type(form.description, typed.description);
  if (photoLink) await user.type(form.photoLink, photoLink);
  await user.selectOptions(form.payout, typed.preferred_payout);
  return form;
}

const send = (user: UserEvent) => user.click(screen.getByRole("button", { name: "Send request" }));

/** What the server would echo back with a refusal: the values it was sent. */
function echo(formData: FormData) {
  return Object.fromEntries(SELL_FIELDS.map((name) => [name, String(formData.get(name) ?? "")]));
}

function replyWith(reply: (formData: FormData) => FormState) {
  // A new object for every reply, as a real server action gives.
  submitSellRequest.mockImplementation(async (_previous, formData) => reply(formData));
}

beforeEach(() => {
  submitSellRequest.mockReset();
  track.mockReset();
});

describe("the sell form before anything is sent", () => {
  it("labels every field and asks for all of them except the photo link", () => {
    render(<SellForm connected />);

    const { photoLink, ...needed } = fields();
    for (const control of Object.values(needed)) expect(control).toBeRequired();
    expect(photoLink).not.toBeRequired();
    expect(screen.getByText(/^Link to photos/)).toHaveTextContent("Link to photos (optional)");
  });

  it("makes the seller choose what they are selling but starts the payout on not sure yet", () => {
    render(<SellForm connected />);

    const form = fields();
    expect(form.collectionType).toHaveValue("");
    expect(form.collectionType).toHaveDisplayValue("Choose one");
    expect(form.payout).toHaveDisplayValue("Not sure yet");
  });

  it("reads the help text out with the fields it belongs to", () => {
    render(<SellForm connected />);

    const form = fields();
    expect(form.email).toHaveAccessibleDescription("Our reply goes here.");
    expect(form.count).toHaveAccessibleDescription("A whole number. A guess is fine.");
    expect(form.photoLink).toHaveAccessibleDescription(/One link starting with https:\/\//);
    expect(form.payout).toHaveAccessibleDescription(/Just a preference for now/);
    expect(form.description).toHaveAccessibleDescription(/Which sets or years/);
  });

  it("opens the condition guide in a new tab, and says so, so the typing is not lost", () => {
    render(<SellForm connected />);

    const guide = screen.getByRole("link", { name: "condition guide (opens in a new tab)" });
    expect(guide).toHaveAttribute("href", "/condition-guide");
    expect(guide).toHaveAttribute("target", "_blank");
  });

  it("warns up front, with the email address, when it is not connected yet", () => {
    const { unmount } = render(<SellForm connected={false} />);

    const notice = screen.getByRole("note");
    expect(notice).toHaveTextContent("This form is not connected yet.");
    expect(notice).toHaveTextContent("your request will not reach us");
    expect(within(notice).getByRole("link", { name: email })).toHaveAttribute("href", `mailto:${email}`);
    unmount();

    render(<SellForm connected />);
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });
});

describe("the spam trap in the sell form", () => {
  it("cannot be found by assistive technology or reached with the Tab key", async () => {
    const user = userEvent.setup();
    render(<SellForm connected />);

    expect(screen.queryByRole("textbox", { name: /leave this field empty/i })).not.toBeInTheDocument();
    const trap = screen.getByLabelText("Leave this field empty");
    expect(trap).toHaveAttribute("name", HONEYPOT_FIELD);
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();

    const button = screen.getByRole("button", { name: "Send request" });
    const stops: Element[] = [];
    for (let presses = 0; presses < 20 && document.activeElement !== button; presses += 1) {
      await user.tab();
      if (document.activeElement) stops.push(document.activeElement);
    }

    const form = fields();
    expect(stops).toEqual([
      form.name,
      form.email,
      form.collectionType,
      form.count,
      form.description,
      screen.getByRole("link", { name: "condition guide (opens in a new tab)" }),
      form.photoLink,
      form.payout,
      button,
    ]);
  });
});

describe("slips the sell form catches in the browser", () => {
  it("lists every missing answer in the order of the form, each linked to its field", async () => {
    const user = userEvent.setup();
    render(<SellForm connected />);

    await send(user);

    const summary = screen.getByRole("alert");
    expect(within(summary).getByRole("heading", { name: "5 fields need another look" })).toBeInTheDocument();
    expect(
      within(summary)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Enter your name.", "#sell-name"],
      ["Enter your email address.", "#sell-email"],
      ["Choose what you would like to sell.", "#sell-collection_type"],
      ["Enter roughly how many cards or items you have. A guess is fine.", "#sell-estimated_count"],
      ["Tell us a little about what you have.", "#sell-description"],
    ]);

    const form = fields();
    expect(form.collectionType).toHaveAttribute("aria-invalid", "true");
    expect(form.collectionType).toHaveAccessibleDescription("Choose what you would like to sell.");
    expect(form.count).toHaveAttribute("aria-invalid", "true");
    // Optional and pre-chosen fields are left alone.
    expect(form.photoLink).not.toHaveAttribute("aria-invalid");
    expect(form.payout).not.toHaveAttribute("aria-invalid");

    expect(document.activeElement).toContainElement(summary);
    expect(submitSellRequest).not.toHaveBeenCalled();
  });

  it("takes the visitor from a problem in the summary to a select as well as to a text field", async () => {
    const user = userEvent.setup();
    render(<SellForm connected />);
    await send(user);

    await user.click(screen.getByRole("link", { name: "Choose what you would like to sell." }));
    expect(fields().collectionType).toHaveFocus();

    await user.click(screen.getByRole("link", { name: "Tell us a little about what you have." }));
    expect(fields().description).toHaveFocus();
  });

  it("turns down a photo link that is not https and a count that is not a number", async () => {
    const user = userEvent.setup();
    render(<SellForm connected />);
    const form = await fillIn(user, { photoLink: "http://photos.example.com/album" });
    await user.clear(form.count);
    await user.type(form.count, "about 50");

    await send(user);

    const summary = screen.getByRole("alert");
    expect(within(summary).getByRole("heading", { name: "2 fields need another look" })).toBeInTheDocument();
    expect(fields().count).toHaveAccessibleDescription("A whole number. A guess is fine. Enter a whole number, like 250.");
    expect(fields().photoLink).toHaveAttribute("aria-invalid", "true");
    expect(fields().photoLink).toHaveAccessibleDescription(
      /Enter one link that starts with https:\/\/, like https:\/\/photos\.example\.com\/my-album\.$/,
    );
    // What was typed stays put, to be corrected rather than typed again.
    expect(fields().photoLink).toHaveValue("http://photos.example.com/album");
    expect(fields().description).toHaveValue(typed.description);
    expect(submitSellRequest).not.toHaveBeenCalled();
  });
});

describe("what the sell form sends", () => {
  it("sends exactly what the seller typed, with the spam trap empty", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks."));
    render(<SellForm connected />);

    await fillIn(user);
    await send(user);
    await screen.findByRole("heading", { name: "Request sent" });

    expect(submitSellRequest).toHaveBeenCalledTimes(1);
    const formData = submitSellRequest.mock.calls[0][1];
    expect(echo(formData)).toEqual(typed);
    expect(formData.get(HONEYPOT_FIELD)).toBe("");
  });

  it("goes through without a photo link", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks."));
    render(<SellForm connected />);

    await fillIn(user, { photoLink: "" });
    await send(user);

    expect(await screen.findByRole("heading", { name: "Request sent" })).toBeInTheDocument();
    expect(submitSellRequest.mock.calls[0][1].get("photo_link")).toBe("");
  });
});

describe("while the sell form is being sent", () => {
  it("says so on the button and to screen readers, and ignores a second press", async () => {
    const user = userEvent.setup();
    const reply = deferred<FormState>();
    submitSellRequest.mockReturnValue(reply.promise);
    render(<SellForm connected />);
    await fillIn(user);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    await send(user);

    const busy = await screen.findByRole("button", { name: "Sending" });
    expect(screen.getByRole("status")).toHaveTextContent("Sending your request");
    expect(busy).toBeEnabled();

    await user.click(busy);
    expect(submitSellRequest).toHaveBeenCalledTimes(1);

    await act(async () => reply.resolve(formSuccess("Thanks.")));
    expect(await screen.findByRole("heading", { name: "Request sent" })).toBeInTheDocument();
  });
});

describe("when the server turns the sell form down", () => {
  it("shows each problem next to its field and keeps every answer", async () => {
    const user = userEvent.setup();
    replyWith((formData) =>
      formInvalid(
        {
          estimated_count: "Enter a number of 1,000,000 or fewer.",
          photo_link: "We could not open that link.",
          preferred_payout: "Choose how you would prefer to be paid.",
        },
        echo(formData),
      ),
    );
    render(<SellForm connected />);
    await fillIn(user);

    await send(user);

    const summary = await screen.findByRole("alert");
    expect(within(summary).getByRole("heading", { name: "3 fields need another look" })).toBeInTheDocument();
    expect(within(summary).getByRole("link", { name: "We could not open that link." })).toHaveAttribute(
      "href",
      "#sell-photo_link",
    );
    expect(document.activeElement).toContainElement(summary);

    const form = fields();
    expect(form.count).toHaveAttribute("aria-invalid", "true");
    expect(form.count).toHaveAccessibleDescription(
      "A whole number. A guess is fine. Enter a number of 1,000,000 or fewer.",
    );
    expect(form.photoLink).toHaveAttribute("aria-invalid", "true");
    expect(form.photoLink).toHaveAccessibleDescription(/We could not open that link\.$/);
    expect(form.payout).toHaveAttribute("aria-invalid", "true");
    expect(form.payout).toHaveAccessibleDescription(/Choose how you would prefer to be paid\.$/);
    for (const untouched of [form.name, form.email, form.collectionType, form.description]) {
      expect(untouched).not.toHaveAttribute("aria-invalid");
    }

    expect(form.name).toHaveValue(typed.name);
    expect(form.email).toHaveValue(typed.email);
    expect(form.collectionType).toHaveValue(typed.collection_type);
    expect(form.count).toHaveValue(typed.estimated_count);
    expect(form.description).toHaveValue(typed.description);
    expect(form.photoLink).toHaveValue(typed.photo_link);
    expect(form.payout).toHaveValue(typed.preferred_payout);
  });

  it("says honestly that it is not connected yet and offers the email address", async () => {
    const user = userEvent.setup();
    replyWith((formData) =>
      formError(`This form is not connected yet, so your request was not sent. Please email us at ${email} instead.`, {
        code: "not_connected",
        values: echo(formData),
      }),
    );
    render(<SellForm connected={false} />);
    await fillIn(user);

    await send(user);

    const summary = await screen.findByRole("alert");
    expect(within(summary).getByRole("heading", { name: "This was not sent" })).toBeInTheDocument();
    expect(summary).toHaveTextContent("This form is not connected yet, so your request was not sent.");
    expect(within(summary).getByRole("link", { name: email })).toHaveAttribute("href", `mailto:${email}`);
    expect(document.activeElement).toContainElement(summary);

    expect(screen.queryByRole("heading", { name: "Request sent" })).not.toBeInTheDocument();
    expect(fields().description).toHaveValue(typed.description);
  });
});

describe("when the sell form goes through", () => {
  it("replaces the form with an announced thank-you and puts focus on it", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks, we have your request."));
    render(<SellForm connected />);
    await fillIn(user);

    await send(user);

    const result = await screen.findByRole("status");
    expect(within(result).getByRole("heading", { name: "Request sent" })).toBeInTheDocument();
    expect(result).toHaveTextContent("Thanks, we have your request.");
    expect(result).toHaveFocus();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("offers a fresh, empty form and starts the seller in its first field", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks."));
    render(<SellForm connected />);
    await fillIn(user);
    await send(user);

    await user.click(await screen.findByRole("button", { name: "Tell us about more cards" }));

    const form = fields();
    expect(form.name).toHaveFocus();
    expect(form.name).toHaveValue("");
    expect(form.collectionType).toHaveValue("");
    expect(form.description).toHaveValue("");
    expect(form.photoLink).toHaveValue("");
    expect(form.payout).toHaveDisplayValue("Not sure yet");
  });

  it("tells analytics the choices only, never what the seller wrote or where the photos are", async () => {
    const user = userEvent.setup();
    replyWith(() => formSuccess("Thanks."));
    render(<SellForm connected />);
    await fillIn(user);

    await send(user);
    await screen.findByRole("heading", { name: "Request sent" });

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("sell_request_submitted", {
      collection_type: "mixed",
      preferred_payout: payout.value,
      has_photo_link: true,
    });
    const reported = JSON.stringify(track.mock.calls);
    for (const personal of [typed.name, typed.email, typed.description, typed.photo_link]) {
      expect(reported).not.toContain(personal);
    }
  });
});

describe("other refusals of the sell form", () => {
  it("says to wait when there were too many tries, keeps every answer and tells analytics nothing", async () => {
    const user = userEvent.setup();
    const wait = "That was a lot of tries in a short time. Please wait a minute and try again.";
    replyWith((formData) => formError(wait, { code: "rate_limited", values: echo(formData) }));
    render(<SellForm connected />);
    const form = await fillIn(user);

    await send(user);

    const summary = await screen.findByRole("alert");
    expect(summary).toHaveTextContent(wait);
    expect(document.activeElement).toContainElement(summary);
    expect(form.name).toHaveValue(typed.name);
    expect(form.description).toHaveValue(typed.description);
    expect(form.photoLink).toHaveValue(typed.photo_link);
    expect(form.payout).toHaveValue(typed.preferred_payout);
    expect(screen.queryByRole("heading", { name: "Request sent" })).not.toBeInTheDocument();
    expect(track).not.toHaveBeenCalled();
  });

  it("shows a refusal as words, never as markup", async () => {
    const user = userEvent.setup();
    replyWith(() => formError('<img src=x onerror="alert(1)"> Something broke on our side.', { code: "failed" }));
    render(<SellForm connected />);
    await fillIn(user);

    await send(user);

    const summary = await screen.findByRole("alert");
    expect(summary).toHaveTextContent('<img src=x onerror="alert(1)"> Something broke on our side.');
    expect(within(summary).queryByRole("img")).not.toBeInTheDocument();
  });

  it("can be sent again after a refusal, and shows the new answer", async () => {
    const user = userEvent.setup();
    replyWith(() => formError("Something broke on our side. Please try again.", { code: "failed" }));
    render(<SellForm connected />);
    await fillIn(user);

    await send(user);
    await screen.findByRole("alert");
    replyWith(() => formSuccess("Thanks. We will reply by email."));
    await send(user);

    expect(await screen.findByRole("heading", { name: "Request sent" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(submitSellRequest).toHaveBeenCalledTimes(2);
    expect(track).toHaveBeenCalledTimes(1);
  });
});
