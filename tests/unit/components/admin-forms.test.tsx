import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ActionButton } from "@/components/admin/action-button";
import { DeleteControl } from "@/components/admin/delete-control";
import { EventForm } from "@/components/admin/event-form";
import { SellRecordForm } from "@/components/admin/sell-record-form";
import { formError, formInvalid, formSuccess, type FormState } from "@/lib/forms/form-state";
import type { AdminVendingEvent } from "@/lib/schedule/types";
import { deferred } from "./helpers";

type Action = (previous: FormState, formData: FormData) => Promise<FormState>;

// The real server actions need a server (sign-in, the database). Their replies are played by the test.
const { saveEvent, updateSellRequest } = vi.hoisted(() => ({
  saveEvent: vi.fn<Action>(),
  updateSellRequest: vi.fn<Action>(),
}));
vi.mock("@/lib/admin/actions", () => ({ saveEvent, updateSellRequest }));

const NOT_CONNECTED = "The database is not connected yet, so nothing was saved.";

beforeEach(() => {
  saveEvent.mockReset();
  updateSellRequest.mockReset();
});

/** What the form sent to the server on its latest submit. */
function sent(action: typeof saveEvent) {
  const formData = action.mock.lastCall?.[1];
  if (!formData) throw new Error("the form was not sent");
  return formData;
}

/* --------------------------------- EventForm --------------------------------- */

const stored: AdminVendingEvent = {
  id: "0b7f6c1e-1111-4222-8333-444455556666",
  title: "Ottawa Card Show",
  venue: "Nepean Sportsplex",
  city: "Ottawa",
  startsOn: "2027-03-13",
  endsOn: "2027-03-14",
  hours: "10am to 4pm",
  details: "Table 12, near the entrance.",
  link: "https://example.com/ottawa-card-show",
  published: true,
};

function eventFields() {
  return {
    title: screen.getByRole("textbox", { name: "Name of the show or market" }),
    startsOn: screen.getByLabelText("Date (first day)"),
    endsOn: screen.getByLabelText("Last day (optional)"),
    hours: screen.getByLabelText("Hours (optional)"),
    venue: screen.getByLabelText("Venue (optional)"),
    city: screen.getByLabelText("Town or city (optional)"),
    details: screen.getByLabelText("Details (optional)"),
    link: screen.getByLabelText("Link to the event’s own page (optional)"),
    published: screen.getByRole("checkbox", { name: /^Show on the website/ }),
  };
}

const save = (user: UserEvent, name = "Add to the schedule") => user.click(screen.getByRole("button", { name }));

describe("the schedule entry form, adding a new entry", () => {
  it("labels every field, says which are optional and explains them", () => {
    render(<EventForm />);
    const form = eventFields();

    expect(form.title).toBeRequired();
    expect(form.startsOn).toBeRequired();
    expect(form.startsOn).toHaveAttribute("type", "date");
    expect(form.endsOn).toHaveAttribute("type", "date");
    for (const optional of [form.endsOn, form.hours, form.venue, form.city, form.details, form.link]) {
      expect(optional).not.toBeRequired();
    }
    expect(form.endsOn).toHaveAccessibleDescription("Only for a show that runs for more than one day.");
    expect(form.link).toHaveAccessibleDescription("Must start with https://");
    for (const control of Object.values(form)) expect(control).not.toHaveAttribute("aria-invalid");

    // Grouped under headings, in order.
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "What and when",
      "Where",
      "Good to know",
      "On the website",
    ]);
    expect(screen.getByRole("region", { name: "Where" })).toContainElement(form.venue);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute("href", "/admin/schedule");
  });

  it("starts as a draft: 'Show on the website' is not ticked, and says what ticking does", () => {
    render(<EventForm />);
    const { published } = eventFields();

    expect(published).not.toBeChecked();
    expect(published).toHaveAccessibleDescription(/Ticked: visitors see it on the schedule page as soon as you save\. Unticked: it stays a draft/);
  });

  it("catches an empty form straight away: nothing is sent, each problem is tied to its field and listed", async () => {
    const user = userEvent.setup();
    render(<EventForm />);

    await save(user);

    expect(saveEvent).not.toHaveBeenCalled();
    const form = eventFields();
    expect(form.title).toBeInvalid();
    expect(form.title).toHaveAccessibleDescription("Enter a name for the event.");
    expect(form.startsOn).toBeInvalid();
    expect(form.startsOn).toHaveAccessibleDescription("Choose the date the event starts.");
    expect(form.venue).not.toHaveAttribute("aria-invalid");

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Nothing was saved yet: 2 fields need another look");
    const links = within(alert).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Enter a name for the event.",
      "Choose the date the event starts.",
    ]);
    expect(links[0]).toHaveAttribute("href", `#${form.title.id}`);
    // The summary takes the keyboard, so the result is read out.
    expect(alert.parentElement).toHaveFocus();

    await user.click(links[1]);
    expect(form.startsOn).toHaveFocus();
  });

  it("says 'one field' when only one needs fixing, and keeps what was typed", async () => {
    const user = userEvent.setup();
    render(<EventForm />);
    const form = eventFields();

    await user.type(form.title, "Spring card show");
    await save(user);

    expect(screen.getByRole("alert")).toHaveTextContent("Nothing was saved yet: one field needs another look");
    expect(form.title).toHaveValue("Spring card show");
    expect(form.title).not.toHaveAttribute("aria-invalid");
  });

  it("refuses a last day before the first day and a link that is not https", async () => {
    const user = userEvent.setup();
    render(<EventForm />);
    const form = eventFields();

    await user.type(form.title, "Spring card show");
    fireEvent.change(form.startsOn, { target: { value: "2027-03-14" } });
    fireEvent.change(form.endsOn, { target: { value: "2027-03-13" } });
    await user.type(form.link, "javascript:alert(1)");
    await save(user);

    expect(saveEvent).not.toHaveBeenCalled();
    expect(form.endsOn).toHaveAccessibleDescription(/The last day cannot be before the first day\./);
    expect(form.link).toBeInvalid();
    expect(form.link).toHaveAccessibleDescription(/Enter one link that starts with https:\/\//);
  });

  it("sends what was typed, and an unticked 'Show on the website' is sent as a draft", async () => {
    const user = userEvent.setup();
    saveEvent.mockResolvedValue(formSuccess("Saved as a draft."));
    render(<EventForm />);
    const form = eventFields();

    await user.type(form.title, "Spring card show");
    fireEvent.change(form.startsOn, { target: { value: "2027-03-14" } });
    await user.type(form.city, "Ottawa");
    await save(user);

    await waitFor(() => expect(saveEvent).toHaveBeenCalledTimes(1));
    const formData = sent(saveEvent);
    expect(formData.get("title")).toBe("Spring card show");
    expect(formData.get("starts_on")).toBe("2027-03-14");
    expect(formData.get("city")).toBe("Ottawa");
    expect(formData.get("published")).toBeNull();
    expect(formData.get("id")).toBeNull();

    const result = await screen.findByText("Saved as a draft.");
    expect(result).toHaveAttribute("role", "status");
    expect(result).toHaveFocus();
  });

  it("ticking 'Show on the website' sends the entry as published", async () => {
    const user = userEvent.setup();
    saveEvent.mockResolvedValue(formSuccess("Saved."));
    render(<EventForm />);
    const form = eventFields();

    await user.type(form.title, "Spring card show");
    fireEvent.change(form.startsOn, { target: { value: "2027-03-14" } });
    await user.click(form.published);
    expect(form.published).toBeChecked();
    await save(user);

    await waitFor(() => expect(saveEvent).toHaveBeenCalledTimes(1));
    expect(sent(saveEvent).get("published")).toBe("on");
  });

  it("the toggle can be worked from its label and from the keyboard", async () => {
    const user = userEvent.setup();
    render(<EventForm />);
    const { published } = eventFields();

    await user.click(screen.getByText("Show on the website"));
    expect(published).toBeChecked();
    published.focus();
    await user.keyboard(" ");
    expect(published).not.toBeChecked();
  });

  it("shows a refusal from the server (not connected) as an alert and keeps everything that was typed", async () => {
    const user = userEvent.setup();
    saveEvent.mockImplementation(async (_previous, formData) =>
      formError(NOT_CONNECTED, {
        code: "not_connected",
        values: {
          title: String(formData.get("title") ?? ""),
          starts_on: String(formData.get("starts_on") ?? ""),
          published: String(formData.get("published") ?? ""),
        },
      }),
    );
    render(<EventForm />);
    const form = eventFields();

    await user.type(form.title, "Spring card show");
    fireEvent.change(form.startsOn, { target: { value: "2027-03-14" } });
    await user.click(form.published);
    await save(user);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Nothing was saved");
    expect(alert).toHaveTextContent(NOT_CONNECTED);
    expect(within(alert).queryByRole("link")).not.toBeInTheDocument();
    expect(alert.parentElement).toHaveFocus();
    expect(form.title).toHaveValue("Spring card show");
    expect(form.startsOn).toHaveValue("2027-03-14");
    expect(form.published).toBeChecked();
  });

  it("shows field problems the server found, tied to their fields", async () => {
    const user = userEvent.setup();
    saveEvent.mockResolvedValue(formInvalid({ title: "That name is already on the schedule for this day." }));
    render(<EventForm />);
    const form = eventFields();

    await user.type(form.title, "Spring card show");
    fireEvent.change(form.startsOn, { target: { value: "2027-03-14" } });
    await save(user);

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByRole("link", { name: "That name is already on the schedule for this day." })).toHaveAttribute(
      "href",
      `#${form.title.id}`,
    );
    expect(form.title).toBeInvalid();
    expect(form.title).toHaveAccessibleDescription("That name is already on the schedule for this day.");
  });

  it("falls back to a plain sentence when the server gives no reason", async () => {
    const user = userEvent.setup();
    saveEvent.mockResolvedValue({ status: "error" });
    render(<EventForm />);
    const form = eventFields();

    await user.type(form.title, "Spring card show");
    fireEvent.change(form.startsOn, { target: { value: "2027-03-14" } });
    await save(user);

    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong. Please try again.");
  });

  it("says it is saving, and a second press while saving does not send it twice", async () => {
    const user = userEvent.setup();
    const reply = deferred<FormState>();
    saveEvent.mockReturnValue(reply.promise);
    render(<EventForm />);
    const form = eventFields();

    await user.type(form.title, "Spring card show");
    fireEvent.change(form.startsOn, { target: { value: "2027-03-14" } });
    await save(user);

    const busy = await screen.findByRole("button", { name: "Saving" });
    expect(screen.getByText("Saving the schedule entry")).toHaveAttribute("role", "status");
    await user.click(busy);
    await user.click(busy);
    expect(saveEvent).toHaveBeenCalledTimes(1);

    await act(async () => reply.resolve(formSuccess("Saved.")));
    expect(await screen.findByRole("button", { name: "Add to the schedule" })).toBeInTheDocument();
    expect(screen.getByText("Saved.")).toBeInTheDocument();
  });

  it("clears an old error as soon as a corrected form is on its way", async () => {
    const user = userEvent.setup();
    const reply = deferred<FormState>();
    saveEvent.mockReturnValue(reply.promise);
    render(<EventForm />);
    const form = eventFields();

    await save(user);
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await user.type(form.title, "Spring card show");
    fireEvent.change(form.startsOn, { target: { value: "2027-03-14" } });
    await save(user);

    await screen.findByRole("button", { name: "Saving" });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(form.title).not.toHaveAttribute("aria-invalid");
    await act(async () => reply.resolve(formSuccess("Saved.")));
  });
});

describe("the schedule entry form, changing an entry", () => {
  it("is filled in with what is stored, including whether it is on the website", () => {
    render(<EventForm event={stored} />);
    const form = eventFields();

    expect(form.title).toHaveValue("Ottawa Card Show");
    expect(form.startsOn).toHaveValue("2027-03-13");
    expect(form.endsOn).toHaveValue("2027-03-14");
    expect(form.hours).toHaveValue("10am to 4pm");
    expect(form.venue).toHaveValue("Nepean Sportsplex");
    expect(form.city).toHaveValue("Ottawa");
    expect(form.details).toHaveValue("Table 12, near the entrance.");
    expect(form.link).toHaveValue("https://example.com/ottawa-card-show");
    expect(form.published).toBeChecked();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to the list" })).toHaveAttribute("href", "/admin/schedule");
  });

  it("copes with an entry that has only a name and a date", () => {
    render(
      <EventForm
        event={{ ...stored, venue: null, city: null, endsOn: null, hours: null, details: null, link: null, published: false }}
      />,
    );
    const form = eventFields();

    for (const empty of [form.endsOn, form.hours, form.venue, form.city, form.details, form.link]) {
      expect(empty).toHaveValue("");
    }
    expect(form.published).not.toBeChecked();
  });

  it("sends the entry's id with the changes, and unticking takes it off the website", async () => {
    const user = userEvent.setup();
    saveEvent.mockResolvedValue(formSuccess("Saved. It is a draft now."));
    render(<EventForm event={stored} />);
    const form = eventFields();

    await user.clear(form.hours);
    await user.type(form.hours, "9am to 3pm");
    await user.click(form.published);
    await save(user, "Save changes");

    await waitFor(() => expect(saveEvent).toHaveBeenCalledTimes(1));
    const formData = sent(saveEvent);
    expect(formData.get("id")).toBe(stored.id);
    expect(formData.get("hours")).toBe("9am to 3pm");
    expect(formData.get("title")).toBe("Ottawa Card Show");
    expect(formData.get("published")).toBeNull();
    expect(await screen.findByText("Saved. It is a draft now.")).toHaveFocus();
  });

  it("shows text the owner typed with HTML in it as text", () => {
    render(<EventForm event={{ ...stored, title: "<b>Big</b> show", details: "<script>alert(1)</script>" }} />);
    const form = eventFields();

    expect(form.title).toHaveValue("<b>Big</b> show");
    expect(form.details).toHaveValue("<script>alert(1)</script>");
  });
});

/* ------------------------------- SellRecordForm ------------------------------- */

const record = { id: "5d0e3c2a-aaaa-4bbb-8ccc-ddddeeeeffff", status: "reviewing", offerCents: 24950, adminNotes: "Asked for photos." } as const;

function recordFields() {
  return {
    status: screen.getByRole("combobox", { name: "Status" }),
    offer: screen.getByLabelText("Your offer, in dollars (CAD) (optional)"),
    notes: screen.getByLabelText("Private notes (optional)"),
  };
}

describe("the owner's records on a sell request", () => {
  it("shows what is stored, with every step of the status as a choice", () => {
    render(<SellRecordForm {...record} />);
    const form = recordFields();

    expect(form.status).toHaveValue("reviewing");
    expect(within(form.status).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "New",
      "Reviewing",
      "Offer sent",
      "Accepted",
      "Declined",
      "Completed",
    ]);
    expect(form.status).toHaveAccessibleDescription("You are looking through what they sent.");
    expect(form.offer).toHaveValue("249.50");
    expect(form.notes).toHaveValue("Asked for photos.");
    expect(form.notes).toHaveAccessibleDescription("Only people who can sign in here see these.");
    expect(form.offer).not.toBeRequired();
  });

  it("leaves the offer and the notes empty when there are none", () => {
    render(<SellRecordForm id={record.id} status="new" offerCents={null} adminNotes={null} />);
    const form = recordFields();

    expect(form.offer).toHaveValue("");
    expect(form.notes).toHaveValue("");
  });

  it("explains the step that is picked as soon as it changes", async () => {
    const user = userEvent.setup();
    render(<SellRecordForm {...record} />);
    const form = recordFields();

    await user.selectOptions(form.status, "Offer sent");

    expect(form.status).toHaveValue("offer_sent");
    expect(form.status).toHaveAccessibleDescription("You have emailed them an offer.");
  });

  it("refuses an offer that is not an amount: nothing is sent and the problem is tied to the field", async () => {
    const user = userEvent.setup();
    render(<SellRecordForm {...record} />);
    const form = recordFields();

    await user.clear(form.offer);
    await user.type(form.offer, "about two hundred");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(updateSellRequest).not.toHaveBeenCalled();
    expect(form.offer).toBeInvalid();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Nothing was saved yet: one field needs another look");
    const link = within(alert).getByRole("link");
    expect(link).toHaveAttribute("href", `#${form.offer.id}`);
    expect(form.offer).toHaveAccessibleDescription(new RegExp(link.textContent ?? "missing"));
    expect(form.offer).toHaveValue("about two hundred");
  });

  it("sends the id, the status, the offer and the notes, and confirms", async () => {
    const user = userEvent.setup();
    updateSellRequest.mockResolvedValue(formSuccess("Saved."));
    render(<SellRecordForm {...record} />);
    const form = recordFields();

    await user.selectOptions(form.status, "Accepted");
    await user.clear(form.offer);
    await user.type(form.offer, "300");
    await user.type(form.notes, " Meeting Saturday.");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(updateSellRequest).toHaveBeenCalledTimes(1));
    const formData = sent(updateSellRequest);
    expect(formData.get("id")).toBe(record.id);
    expect(formData.get("status")).toBe("accepted");
    expect(formData.get("offer")).toBe("300");
    expect(formData.get("admin_notes")).toBe("Asked for photos. Meeting Saturday.");

    const result = await screen.findByText("Saved.");
    expect(result).toHaveAttribute("role", "status");
    expect(result).toHaveFocus();
    // What was picked and typed stays in the form after saving.
    expect(form.status).toHaveValue("accepted");
    expect(form.offer).toHaveValue("300");
  });

  it("shows the server's refusal and keeps the owner's changes", async () => {
    const user = userEvent.setup();
    updateSellRequest.mockImplementation(async (_previous, formData) =>
      formError(NOT_CONNECTED, {
        code: "not_connected",
        values: {
          status: String(formData.get("status")),
          offer: String(formData.get("offer")),
          admin_notes: String(formData.get("admin_notes")),
        },
      }),
    );
    render(<SellRecordForm {...record} />);
    const form = recordFields();

    await user.selectOptions(form.status, "Declined");
    await user.click(screen.getByRole("button", { name: "Save" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(NOT_CONNECTED);
    expect(form.status).toHaveValue("declined");
    expect(form.offer).toHaveValue("249.50");
    expect(form.notes).toHaveValue("Asked for photos.");
  });

  it("says it is saving and does not send twice", async () => {
    const user = userEvent.setup();
    const reply = deferred<FormState>();
    updateSellRequest.mockReturnValue(reply.promise);
    render(<SellRecordForm {...record} />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    const busy = await screen.findByRole("button", { name: "Saving" });
    expect(screen.getByText("Saving your records for this sell request")).toHaveAttribute("role", "status");
    await user.click(busy);
    expect(updateSellRequest).toHaveBeenCalledTimes(1);

    await act(async () => reply.resolve(formSuccess("Saved.")));
    expect(await screen.findByRole("button", { name: "Save" })).toBeInTheDocument();
  });
});

/* -------------------------------- ActionButton -------------------------------- */

describe("a one-click action button", () => {
  it("names the row it belongs to for screen readers and sends its fields", async () => {
    const user = userEvent.setup();
    const action = vi.fn<Action>().mockResolvedValue(formSuccess("Marked as read."));
    render(
      <ActionButton action={action} fields={{ id: "m-1", status: "read" }} pendingLabel="Marking" context="the message from Misty">
        Mark as read
      </ActionButton>,
    );

    await user.click(screen.getByRole("button", { name: /^Mark as read\s*the message from Misty$/ }));

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    const formData = action.mock.lastCall![1];
    expect(formData.get("id")).toBe("m-1");
    expect(formData.get("status")).toBe("read");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Marked as read."));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows why it did not work as an alert", async () => {
    const user = userEvent.setup();
    const action = vi.fn<Action>().mockResolvedValue(formError(NOT_CONNECTED));
    render(
      <ActionButton action={action} fields={{ id: "m-1" }} pendingLabel="Marking">
        Mark as read
      </ActionButton>,
    );

    await user.click(screen.getByRole("button", { name: "Mark as read" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(NOT_CONNECTED);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("shows it is working and ignores more presses until the answer arrives", async () => {
    const user = userEvent.setup();
    const reply = deferred<FormState>();
    const action = vi.fn<Action>().mockReturnValue(reply.promise);
    render(
      <ActionButton action={action} fields={{ id: "e-1", published: "true" }} pendingLabel="Publishing">
        Publish
      </ActionButton>,
    );

    await user.click(screen.getByRole("button", { name: "Publish" }));
    const busy = await screen.findByRole("button", { name: "Publishing" });
    expect(busy).toBeEnabled();
    await user.click(busy);
    await user.click(busy);
    expect(action).toHaveBeenCalledTimes(1);

    await act(async () => reply.resolve(formSuccess("Published.")));
    expect(await screen.findByRole("button", { name: "Publish" })).toBeInTheDocument();
  });
});

/* -------------------------------- DeleteControl ------------------------------- */

describe("deleting for good", () => {
  it("a plain click deletes nothing", async () => {
    const user = userEvent.setup();
    const action = vi.fn<Action>().mockResolvedValue(formSuccess("Deleted."));
    render(<DeleteControl action={action} id="m-1" question="Delete this message for good?" />);

    await user.click(screen.getByRole("button", { name: "Hold to delete for good" }));
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 100)));

    expect(action).not.toHaveBeenCalled();
  });

  it("the two-step alternative asks the question, and 'yes' sends the row's id once", async () => {
    const user = userEvent.setup();
    const reply = deferred<FormState>();
    const action = vi.fn<Action>().mockReturnValue(reply.promise);
    render(<DeleteControl action={action} id="m-1" question="Delete this message for good?" />);

    await user.click(screen.getByRole("button", { name: "Cannot hold? Confirm in two steps" }));
    const question = screen.getByRole("group", { name: "Delete this message for good?" });
    expect(action).not.toHaveBeenCalled();
    await user.click(within(question).getByRole("button", { name: "Yes, delete for good" }));

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    expect(action.mock.lastCall![1].get("id")).toBe("m-1");
    // While the server works the button says so and cannot be used again.
    await waitFor(() => expect(screen.getAllByRole("status").some((status) => status.textContent === "Deleting.")).toBe(true));
    expect(screen.getByRole("button", { name: "Cannot hold? Confirm in two steps" })).toBeDisabled();

    await act(async () => reply.resolve(formError("That could not be deleted because the database is not connected.")));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That could not be deleted because the database is not connected.",
    );
    expect(action).toHaveBeenCalledTimes(1);
  });

  it("cancelling the question deletes nothing", async () => {
    const user = userEvent.setup();
    const action = vi.fn<Action>();
    render(<DeleteControl action={action} id="m-1" question="Delete this message for good?" />);

    await user.click(screen.getByRole("button", { name: "Cannot hold? Confirm in two steps" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(action).not.toHaveBeenCalled();
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });
});
