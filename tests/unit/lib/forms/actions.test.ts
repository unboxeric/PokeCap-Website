import { beforeEach, describe, expect, it, vi } from "vitest";
import { siteConfig } from "@/config/site";
import { HONEYPOT_FIELD } from "@/lib/forms/form-data";
import { IDLE_FORM_STATE } from "@/lib/forms/form-state";
import { argsOf, fakeDatabase, formDataOf } from "../fake-database";

/**
 * The server actions behind the two public forms (src/lib/forms/actions.ts).
 * Each is a public endpoint, so the order matters: rate limit, honeypot,
 * validation, and only then the database.
 */

const mocks = vi.hoisted(() => ({
  rateLimit: vi.fn(),
  getClientIp: vi.fn(),
  database: null as unknown,
}));
vi.mock("@/lib/security/rate-limit", () => ({ rateLimit: (...args: unknown[]) => mocks.rateLimit(...args) }));
vi.mock("@/lib/security/request", () => ({ getClientIp: () => mocks.getClientIp() }));
vi.mock("@/lib/supabase/admin", () => ({ getAdminSupabase: () => mocks.database }));

const { submitContact, submitSellRequest } = await import("@/lib/forms/actions");

const VISITOR_EMAIL = "ash@example.com";
const MESSAGE = "Will you be at the show on Saturday?";

const contact = { name: "  Ash Ketchum ", email: " Ash@Example.com ", topic: "show", message: MESSAGE };
const sell = {
  name: "Ash Ketchum",
  email: VISITOR_EMAIL,
  collection_type: "singles",
  estimated_count: "240",
  description: "A binder of singles, mostly near mint.",
  photo_link: "photos.example.com/album",
  preferred_payout: "undecided",
};

let log: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  mocks.rateLimit.mockReset().mockResolvedValue({ success: true, retryAfter: 0 });
  mocks.getClientIp.mockReset().mockResolvedValue("203.0.113.7");
  mocks.database = null;
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("sending the contact form", () => {
  it("saves a good message with cleaned values, naming each column, and thanks the visitor", async () => {
    const database = fakeDatabase({ data: null, error: null });
    mocks.database = database.client;

    const result = await submitContact(IDLE_FORM_STATE, formDataOf(contact));

    expect(result).toEqual({
      status: "success",
      message: `Thanks, your message is with us. We reply ${siteConfig.contact.responseTime}.`,
    });
    const query = database.onlyQuery();
    expect(argsOf(query, "from")).toEqual(["contact_messages"]);
    expect(argsOf(query, "insert")).toEqual([
      { name: "Ash Ketchum", email: "ash@example.com", topic: "show", message: MESSAGE },
    ]);
  });

  it("stores only the four fields of the form, whatever else is sent along", async () => {
    const database = fakeDatabase({ data: null, error: null });
    mocks.database = database.client;
    await submitContact(
      IDLE_FORM_STATE,
      formDataOf({ ...contact, status: "archived", id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11", created_at: "2020-01-01" }),
    );
    const [row] = argsOf(database.onlyQuery(), "insert") as [Record<string, unknown>];
    expect(Object.keys(row).sort()).toEqual(["email", "message", "name", "topic"]);
  });

  it("limits by the caller's address, in the bucket for forms, before anything else", async () => {
    const database = fakeDatabase();
    mocks.database = database.client;
    mocks.rateLimit.mockResolvedValue({ success: false, retryAfter: 240 });

    const result = await submitContact(IDLE_FORM_STATE, formDataOf(contact));

    expect(mocks.rateLimit).toHaveBeenCalledWith("form", "203.0.113.7");
    expect(result).toMatchObject({
      status: "error",
      code: "rate_limited",
      message: "That was a lot of tries in a short time. Please try again in about 4 minutes.",
    });
    expect(database.queries).toEqual([]);
  });

  it("gives the typed values back when it asks the visitor to wait, so nothing has to be retyped", async () => {
    mocks.rateLimit.mockResolvedValue({ success: false, retryAfter: 30 });
    const result = await submitContact(IDLE_FORM_STATE, formDataOf(contact));
    expect(result.values).toEqual(contact);
  });

  it("limits a bot's honeypot submissions too", async () => {
    mocks.rateLimit.mockResolvedValue({ success: false, retryAfter: 30 });
    const result = await submitContact(IDLE_FORM_STATE, formDataOf({ ...contact, [HONEYPOT_FIELD]: "https://spam.example" }));
    expect(result.code).toBe("rate_limited");
  });

  it("answers a filled honeypot exactly like a success, and stores nothing", async () => {
    const database = fakeDatabase();
    mocks.database = database.client;

    const bot = await submitContact(IDLE_FORM_STATE, formDataOf({ ...contact, [HONEYPOT_FIELD]: "https://spam.example" }));
    const person = await submitContact(IDLE_FORM_STATE, formDataOf(contact));

    expect(bot).toEqual(person);
    expect(bot.status).toBe("success");
    // Only the real person's message reached the database.
    expect(database.queries).toHaveLength(1);
  });

  it("answers a filled honeypot like a success even when the rest of the form is nonsense", async () => {
    const database = fakeDatabase();
    mocks.database = database.client;
    const result = await submitContact(IDLE_FORM_STATE, formDataOf({ [HONEYPOT_FIELD]: "x" }));
    expect(result.status).toBe("success");
    expect(database.queries).toEqual([]);
  });

  it("points out each field that needs another look, keeps what was typed and stores nothing", async () => {
    const database = fakeDatabase();
    mocks.database = database.client;
    const typed = { name: "", email: "not-an-address", topic: "show", message: MESSAGE };

    const result = await submitContact(IDLE_FORM_STATE, formDataOf(typed));

    expect(result).toMatchObject({ status: "error", code: "invalid", values: typed });
    expect(Object.keys(result.fieldErrors ?? {}).sort()).toEqual(["email", "name"]);
    expect(database.queries).toEqual([]);
  });

  it("checks the form before it looks for the database, so demo mode still shows field problems", async () => {
    const result = await submitContact(IDLE_FORM_STATE, formDataOf({ ...contact, email: "" }));
    expect(result.code).toBe("invalid");
  });

  it("says plainly that the form is not connected yet in demo mode, and offers the email address", async () => {
    const result = await submitContact(IDLE_FORM_STATE, formDataOf(contact));
    expect(result).toMatchObject({ status: "error", code: "not_connected", values: contact });
    expect(result.message).toContain("not connected yet");
    expect(result.message).toContain("your message was not sent");
    expect(result.message).toContain(siteConfig.contact.email);
  });

  it("apologises without passing the database's error on to the visitor", async () => {
    mocks.database = fakeDatabase({
      data: null,
      error: { code: "23514", message: "violates check constraint", details: `Failing row contains (${VISITOR_EMAIL}, ${MESSAGE})` },
    }).client;

    const result = await submitContact(IDLE_FORM_STATE, formDataOf(contact));

    expect(result).toMatchObject({ status: "error", code: "failed", values: contact });
    expect(result.message).toContain(siteConfig.contact.email);
    expect(result.message).not.toMatch(/23514|constraint|Failing row/);
  });

  it("logs the error code for the owner, and never what the visitor wrote", async () => {
    mocks.database = fakeDatabase({
      data: null,
      error: { code: "23514", message: "violates check constraint", details: `Failing row contains (${VISITOR_EMAIL}, ${MESSAGE})` },
    }).client;
    await submitContact(IDLE_FORM_STATE, formDataOf(contact));

    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain("23514");
    expect(logged).not.toContain(MESSAGE);
    expect(logged).not.toMatch(/ash@example\.com/i);
    expect(logged).not.toContain("Ash Ketchum");
    expect(logged).not.toContain("Failing row");
  });

  it("apologises, and logs nothing personal, when the database cannot be reached at all", async () => {
    mocks.database = fakeDatabase(new TypeError(`fetch failed for ${VISITOR_EMAIL}`)).client;
    const result = await submitContact(IDLE_FORM_STATE, formDataOf(contact));
    expect(result).toMatchObject({ status: "error", code: "failed" });
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain("TypeError");
    expect(logged).not.toMatch(/ash@example\.com/i);
  });

  it("treats an uploaded file in place of text as an empty answer", async () => {
    const formData = formDataOf(contact);
    formData.set("message", new File(["x"], "message.txt"));
    const result = await submitContact(IDLE_FORM_STATE, formData);
    expect(result.code).toBe("invalid");
    expect(result.fieldErrors).toHaveProperty("message");
  });
});

describe("sending the sell form", () => {
  it("saves a good request: count as a number, link tidied to https, into its own table", async () => {
    const database = fakeDatabase({ data: null, error: null });
    mocks.database = database.client;

    const result = await submitSellRequest(IDLE_FORM_STATE, formDataOf(sell));

    expect(result).toEqual({
      status: "success",
      message: "Thanks, we have your request. We will look through what you have told us and reply by email.",
    });
    const query = database.onlyQuery();
    expect(argsOf(query, "from")).toEqual(["sell_submissions"]);
    expect(argsOf(query, "insert")).toEqual([
      {
        name: "Ash Ketchum",
        email: VISITOR_EMAIL,
        collection_type: "singles",
        estimated_count: 240,
        description: "A binder of singles, mostly near mint.",
        photo_links: "https://photos.example.com/album",
        preferred_payout: "undecided",
      },
    ]);
  });

  it("never lets a visitor set the owner's own columns: status, offer or notes", async () => {
    const database = fakeDatabase({ data: null, error: null });
    mocks.database = database.client;
    await submitSellRequest(
      IDLE_FORM_STATE,
      formDataOf({ ...sell, status: "accepted", offer_cents: "999999", admin_notes: "pay me", photo_links: "http://evil.example" }),
    );
    const [row] = argsOf(database.onlyQuery(), "insert") as [Record<string, unknown>];
    expect(Object.keys(row).sort()).toEqual(
      ["collection_type", "description", "email", "estimated_count", "name", "photo_links", "preferred_payout"].sort(),
    );
    expect(row.photo_links).toBe("https://photos.example.com/album");
  });

  it("stores no link when none was given", async () => {
    const database = fakeDatabase({ data: null, error: null });
    mocks.database = database.client;
    await submitSellRequest(IDLE_FORM_STATE, formDataOf({ ...sell, photo_link: "" }));
    expect((argsOf(database.onlyQuery(), "insert") as [Record<string, unknown>])[0].photo_links).toBeNull();
  });

  it("refuses a link that is not https and stores nothing", async () => {
    const database = fakeDatabase();
    mocks.database = database.client;
    for (const photo_link of ["javascript:alert(1)", "http://example.com/album", "data:text/html,x"]) {
      const result = await submitSellRequest(IDLE_FORM_STATE, formDataOf({ ...sell, photo_link }));
      expect(result.code, photo_link).toBe("invalid");
      expect(result.fieldErrors).toHaveProperty("photo_link");
    }
    expect(database.queries).toEqual([]);
  });

  it("limits by the caller's address before anything else", async () => {
    const database = fakeDatabase();
    mocks.database = database.client;
    mocks.rateLimit.mockResolvedValue({ success: false, retryAfter: 45 });
    const result = await submitSellRequest(IDLE_FORM_STATE, formDataOf(sell));
    expect(mocks.rateLimit).toHaveBeenCalledWith("form", "203.0.113.7");
    expect(result).toMatchObject({ code: "rate_limited", values: sell });
    expect(result.message).toContain("wait a minute");
    expect(database.queries).toEqual([]);
  });

  it("answers a filled honeypot like a success and stores nothing", async () => {
    const database = fakeDatabase();
    mocks.database = database.client;
    const result = await submitSellRequest(IDLE_FORM_STATE, formDataOf({ ...sell, [HONEYPOT_FIELD]: "bot" }));
    expect(result).toEqual({
      status: "success",
      message: "Thanks, we have your request. We will look through what you have told us and reply by email.",
    });
    expect(database.queries).toEqual([]);
  });

  it("says the form is not connected yet in demo mode, and offers the email address", async () => {
    const result = await submitSellRequest(IDLE_FORM_STATE, formDataOf(sell));
    expect(result).toMatchObject({ status: "error", code: "not_connected", values: sell });
    expect(result.message).toContain("your request was not sent");
    expect(result.message).toContain(siteConfig.contact.email);
  });

  it("apologises without passing the database's error on, and keeps what was typed", async () => {
    mocks.database = fakeDatabase({ data: null, error: { code: "08006", message: "connection failure" } }).client;
    const result = await submitSellRequest(IDLE_FORM_STATE, formDataOf(sell));
    expect(result).toMatchObject({ status: "error", code: "failed", values: sell });
    expect(result.message).not.toMatch(/08006|connection failure/);
  });

  it("promises no price, payout percentage or turnaround time in its answers", async () => {
    mocks.database = fakeDatabase({ data: null, error: null }).client;
    const result = await submitSellRequest(IDLE_FORM_STATE, formDataOf(sell));
    expect(result.message).not.toMatch(/\$|%|\d+ (hours?|days?|weeks?)/);
  });
});
