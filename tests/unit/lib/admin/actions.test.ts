import { beforeEach, describe, expect, it, vi } from "vitest";
import { IDLE_FORM_STATE, type FormState } from "@/lib/forms/form-state";
import { argsOf, fakeDatabase, formDataOf } from "../fake-database";

/**
 * Everything the admin area can change (src/lib/admin/actions.ts). Each
 * action is a public endpoint: the first thing it must do, every time, is
 * check again that the caller is a signed-in admin.
 */

const mocks = vi.hoisted(() => ({
  getAdminSession: vi.fn(),
  isAdminPreview: vi.fn(),
  rateLimit: vi.fn(),
  database: null as unknown,
  updateTag: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({
  getAdminSession: () => mocks.getAdminSession(),
  isAdminPreview: () => mocks.isAdminPreview(),
}));
vi.mock("@/lib/security/rate-limit", () => ({ rateLimit: (...args: unknown[]) => mocks.rateLimit(...args) }));
vi.mock("@/lib/supabase/admin", () => ({ getAdminSupabase: () => mocks.database }));
vi.mock("@/lib/schedule/queries", () => ({ SCHEDULE_TAG: "schedule" }));
vi.mock("next/cache", () => ({
  updateTag: (tag: string) => mocks.updateTag(tag),
  refresh: () => mocks.refresh(),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));

const actions = await import("@/lib/admin/actions");

const ID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";
const ADMIN = { userId: "user_owner", isAuthenticated: true, isAdmin: true, role: "admin" };

const event = {
  title: "Ottawa card show",
  starts_on: "2026-12-20",
  ends_on: "",
  hours: "10am to 4pm",
  venue: "Community Centre",
  city: "Ottawa",
  details: "Bring cards.",
  link: "example.com/show",
  published: "on",
};
const record = { status: "offer_sent", offer: "249.50", admin_notes: "Called on Tuesday." };

/** Every action, with a form that would succeed for an admin. */
const everyAction: [name: string, run: () => Promise<FormState>][] = [
  ["saveEvent (add)", () => actions.saveEvent(IDLE_FORM_STATE, formDataOf(event))],
  ["saveEvent (change)", () => actions.saveEvent(IDLE_FORM_STATE, formDataOf({ ...event, id: ID }))],
  ["setEventPublished", () => actions.setEventPublished(IDLE_FORM_STATE, formDataOf({ id: ID, published: "true" }))],
  ["deleteEvent", () => actions.deleteEvent(IDLE_FORM_STATE, formDataOf({ id: ID }))],
  ["updateSellRequest", () => actions.updateSellRequest(IDLE_FORM_STATE, formDataOf({ ...record, id: ID }))],
  ["deleteSellRequest", () => actions.deleteSellRequest(IDLE_FORM_STATE, formDataOf({ id: ID }))],
  ["setMessageStatus", () => actions.setMessageStatus(IDLE_FORM_STATE, formDataOf({ id: ID, status: "read" }))],
  ["deleteMessage", () => actions.deleteMessage(IDLE_FORM_STATE, formDataOf({ id: ID }))],
];

let database: ReturnType<typeof fakeDatabase>;
let log: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  mocks.getAdminSession.mockReset().mockResolvedValue(ADMIN);
  mocks.isAdminPreview.mockReset().mockReturnValue(false);
  mocks.rateLimit.mockReset().mockResolvedValue({ success: true, retryAfter: 0 });
  mocks.updateTag.mockReset();
  mocks.refresh.mockReset();
  database = fakeDatabase({ data: [{ id: ID, starts_on: "2026-12-20", ends_on: null }], error: null });
  mocks.database = database.client;
  log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-15T15:00:00Z"));
  return () => vi.useRealTimers();
});

describe("every admin action checks who is calling", () => {
  it("covers every action the file exports", () => {
    const tested = new Set(everyAction.map(([name]) => name.split(" ")[0]));
    expect([...tested].sort()).toEqual(Object.keys(actions).sort());
  });

  it.each(everyAction)("%s refuses a caller who is not a signed-in admin, and touches nothing", async (_name, run) => {
    mocks.getAdminSession.mockResolvedValue(null);

    const result = await run();

    expect(result).toMatchObject({
      status: "error",
      code: "failed",
      message: "You need to be signed in as an admin to do that. Sign in again and retry.",
    });
    expect(database.queries).toEqual([]);
    expect(mocks.updateTag).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
    // Not even the rate limiter is asked on behalf of a stranger.
    expect(mocks.rateLimit).not.toHaveBeenCalled();
  });

  it.each(everyAction)("%s re-checks on every call, not once", async (_name, run) => {
    await run().catch(() => {});
    await run().catch(() => {});
    expect(mocks.getAdminSession).toHaveBeenCalledTimes(2);
  });

  it.each(everyAction)("%s is rate limited by the admin's own user id, and then touches nothing", async (_name, run) => {
    mocks.rateLimit.mockResolvedValue({ success: false, retryAfter: 30 });

    const result = await run();

    expect(mocks.rateLimit).toHaveBeenCalledWith("admin", "user_owner");
    expect(result).toMatchObject({ status: "error", code: "rate_limited" });
    expect(database.queries).toEqual([]);
  });

  it.each(everyAction)("%s says nothing was changed when no database is connected", async (_name, run) => {
    mocks.database = null;
    const result = await run();
    expect(result).toMatchObject({ status: "error", code: "not_connected" });
    expect(result.message).toContain("nothing was changed");
    expect(result.message).toContain("Setup page");
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });

  it.each(everyAction)("%s says the rows are samples in the local preview", async (_name, run) => {
    mocks.database = null;
    mocks.isAdminPreview.mockReturnValue(true);
    const result = await run();
    expect(result).toMatchObject({ status: "error", code: "not_connected" });
    expect(result.message).toContain("preview with sample data");
  });

  it.each(everyAction)("%s never passes a database error on to the browser", async (_name, run) => {
    database.answerWith({ data: null, error: { code: "42501", message: "permission denied", details: "secret row" } });
    const result = await run();
    expect(result).toMatchObject({ status: "error", code: "failed" });
    expect(result.message).not.toMatch(/42501|permission denied|secret row/);
    expect(JSON.stringify(log.mock.calls)).toContain("42501");
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret row");
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });

  it.each(everyAction)("%s does not crash when the database cannot be reached", async (_name, run) => {
    database.answerWith(new TypeError("fetch failed"));
    expect(await run()).toMatchObject({ status: "error", code: "failed" });
  });
});

describe("ids that are not row ids", () => {
  const badIds = ["", "42", "../1", `${ID}' or '1'='1`, `${ID},published.eq.true`, "*"];

  it.each(badIds.filter((id) => id !== ""))("saveEvent refuses to change the entry %j", async (id) => {
    const result = await actions.saveEvent(IDLE_FORM_STATE, formDataOf({ ...event, id }));
    expect(result).toMatchObject({ status: "error", code: "failed" });
    expect(database.queries).toEqual([]);
  });

  it.each(badIds)("the other actions refuse the id %j without asking the database", async (id) => {
    const forms: Promise<FormState>[] = [
      actions.setEventPublished(IDLE_FORM_STATE, formDataOf({ id, published: "true" })),
      actions.deleteEvent(IDLE_FORM_STATE, formDataOf({ id })),
      actions.updateSellRequest(IDLE_FORM_STATE, formDataOf({ ...record, id })),
      actions.deleteSellRequest(IDLE_FORM_STATE, formDataOf({ id })),
      actions.setMessageStatus(IDLE_FORM_STATE, formDataOf({ id, status: "read" })),
      actions.deleteMessage(IDLE_FORM_STATE, formDataOf({ id })),
    ];
    for (const result of await Promise.all(forms)) {
      expect(result).toMatchObject({ status: "error", code: "failed" });
      expect(result.message).toContain("no longer exists");
    }
    expect(database.queries).toEqual([]);
  });

  it("refuses an uploaded file in place of an id", async () => {
    const formData = new FormData();
    formData.set("id", new File([ID], "id.txt"));
    expect(await actions.deleteMessage(IDLE_FORM_STATE, formData)).toMatchObject({ status: "error", code: "failed" });
    expect(database.queries).toEqual([]);
  });
});

describe("saving a schedule entry", () => {
  it("adds a new entry with cleaned values, clears the cached public schedule and returns to the list", async () => {
    await expect(actions.saveEvent(IDLE_FORM_STATE, formDataOf(event))).rejects.toThrow(
      "REDIRECT /admin/schedule?notice=event-created-live",
    );
    const query = database.onlyQuery();
    expect(argsOf(query, "from")).toEqual(["vending_events"]);
    expect(argsOf(query, "insert")).toEqual([
      {
        title: "Ottawa card show",
        venue: "Community Centre",
        city: "Ottawa",
        starts_on: "2026-12-20",
        ends_on: null,
        hours: "10am to 4pm",
        details: "Bring cards.",
        link: "https://example.com/show",
        published: true,
      },
    ]);
    expect(mocks.updateTag).toHaveBeenCalledWith("schedule");
  });

  it("saves a new entry as a draft unless the box was ticked", async () => {
    const draft: Record<string, string> = { ...event };
    delete draft.published;
    await expect(actions.saveEvent(IDLE_FORM_STATE, formDataOf(draft))).rejects.toThrow("notice=event-created-draft");
    expect((argsOf(database.onlyQuery(), "insert") as [{ published: boolean }])[0].published).toBe(false);
  });

  it("tells the owner when a published entry's date has already passed", async () => {
    await expect(
      actions.saveEvent(IDLE_FORM_STATE, formDataOf({ ...event, starts_on: "2026-12-14" })),
    ).rejects.toThrow("notice=event-created-past");
  });

  it("still counts an event happening today (in Ottawa) as live", async () => {
    await expect(
      actions.saveEvent(IDLE_FORM_STATE, formDataOf({ ...event, starts_on: "2026-12-15" })),
    ).rejects.toThrow("notice=event-created-live");
  });

  it("changes an existing entry by its id, stays on the form and clears the cached schedule", async () => {
    const result = await actions.saveEvent(IDLE_FORM_STATE, formDataOf({ ...event, id: ID }));
    expect(result).toEqual({ status: "success", message: "Saved. It is live on the schedule page." });
    const query = database.onlyQuery();
    expect(query.map((call) => call.method)).toEqual(["from", "update", "eq", "select"]);
    expect(argsOf(query, "eq")).toEqual(["id", ID]);
    expect(mocks.updateTag).toHaveBeenCalledWith("schedule");
  });

  it("cannot be used to set columns the form does not have", async () => {
    await actions.saveEvent(
      IDLE_FORM_STATE,
      formDataOf({ ...event, id: ID, created_at: "2020-01-01", updated_at: "2020-01-01", owner: "x" }),
    );
    const [row] = argsOf(database.onlyQuery(), "update") as [Record<string, unknown>];
    expect(Object.keys(row).sort()).toEqual(
      ["city", "details", "ends_on", "hours", "link", "published", "starts_on", "title", "venue"].sort(),
    );
  });

  it("says so when the entry was deleted in the meantime, and leaves the cache alone", async () => {
    database.answerWith({ data: [], error: null });
    const result = await actions.saveEvent(IDLE_FORM_STATE, formDataOf({ ...event, id: ID }));
    expect(result).toMatchObject({ status: "error", code: "failed", values: event });
    expect(result.message).toContain("no longer exists");
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });

  it("points out the fields that need another look, keeps what was typed and saves nothing", async () => {
    const typed = { ...event, title: "", starts_on: "2026-02-30", link: "javascript:alert(1)" };
    const result = await actions.saveEvent(IDLE_FORM_STATE, formDataOf(typed));
    expect(result).toMatchObject({ status: "error", code: "invalid", values: typed });
    expect(Object.keys(result.fieldErrors ?? {}).sort()).toEqual(["link", "starts_on", "title"]);
    expect(database.queries).toEqual([]);
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });

  it("gives the typed values back to a caller it refuses, so a signed-out owner does not lose their typing", async () => {
    mocks.getAdminSession.mockResolvedValue(null);
    expect((await actions.saveEvent(IDLE_FORM_STATE, formDataOf(event))).values).toEqual(event);
  });
});

describe("publishing, unpublishing and deleting a schedule entry", () => {
  it("publishes an entry and says it is live", async () => {
    await expect(
      actions.setEventPublished(IDLE_FORM_STATE, formDataOf({ id: ID, published: "true" })),
    ).rejects.toThrow("REDIRECT /admin/schedule?notice=event-published");
    const query = database.onlyQuery();
    expect(argsOf(query, "update")).toEqual([{ published: true }]);
    expect(argsOf(query, "eq")).toEqual(["id", ID]);
    expect(mocks.updateTag).toHaveBeenCalledWith("schedule");
  });

  it("says when a published entry's date has already passed", async () => {
    database.answerWith({ data: [{ id: ID, starts_on: "2026-12-01", ends_on: "2026-12-02" }], error: null });
    await expect(
      actions.setEventPublished(IDLE_FORM_STATE, formDataOf({ id: ID, published: "true" })),
    ).rejects.toThrow("notice=event-published-past");
  });

  it("moves an entry back to drafts and clears the cached schedule, so it leaves the public page at once", async () => {
    await expect(
      actions.setEventPublished(IDLE_FORM_STATE, formDataOf({ id: ID, published: "false" })),
    ).rejects.toThrow("notice=event-unpublished");
    expect(argsOf(database.onlyQuery(), "update")).toEqual([{ published: false }]);
    expect(mocks.updateTag).toHaveBeenCalledWith("schedule");
  });

  it.each(["", "on", "1", "yes", "TRUE", "null"])("refuses the unclear wish %j rather than guessing", async (published) => {
    const result = await actions.setEventPublished(IDLE_FORM_STATE, formDataOf({ id: ID, published }));
    expect(result).toMatchObject({ status: "error", code: "failed" });
    expect(database.queries).toEqual([]);
  });

  it("deletes exactly the entry named, clears the cached schedule and returns to the list", async () => {
    await expect(actions.deleteEvent(IDLE_FORM_STATE, formDataOf({ id: ID }))).rejects.toThrow(
      "REDIRECT /admin/schedule?notice=event-deleted",
    );
    const query = database.onlyQuery();
    expect(query.map((call) => call.method)).toEqual(["from", "delete", "eq", "select"]);
    expect(argsOf(query, "from")).toEqual(["vending_events"]);
    expect(argsOf(query, "eq")).toEqual(["id", ID]);
    expect(mocks.updateTag).toHaveBeenCalledWith("schedule");
  });

  it("treats an entry somebody already deleted as deleted", async () => {
    database.answerWith({ data: [], error: null });
    await expect(actions.deleteEvent(IDLE_FORM_STATE, formDataOf({ id: ID }))).rejects.toThrow("notice=event-deleted");
  });
});

describe("the owner's records on a sell request", () => {
  it("saves the status, the offer in cents and the notes, on that request only", async () => {
    const result = await actions.updateSellRequest(IDLE_FORM_STATE, formDataOf({ ...record, id: ID }));
    expect(result).toEqual({ status: "success", message: "Saved. Only you can see the offer and your notes." });
    const query = database.onlyQuery();
    expect(argsOf(query, "from")).toEqual(["sell_submissions"]);
    expect(argsOf(query, "update")).toEqual([{ status: "offer_sent", offer_cents: 24950, admin_notes: "Called on Tuesday." }]);
    expect(argsOf(query, "eq")).toEqual(["id", ID]);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("cannot be used to rewrite what the visitor sent", async () => {
    await actions.updateSellRequest(
      IDLE_FORM_STATE,
      formDataOf({ ...record, id: ID, name: "Someone Else", email: "x@evil.example", description: "changed" }),
    );
    const [row] = argsOf(database.onlyQuery(), "update") as [Record<string, unknown>];
    expect(Object.keys(row).sort()).toEqual(["admin_notes", "offer_cents", "status"]);
  });

  it("clears the offer and the notes when they are emptied", async () => {
    await actions.updateSellRequest(IDLE_FORM_STATE, formDataOf({ status: "new", offer: "", admin_notes: "", id: ID }));
    expect(argsOf(database.onlyQuery(), "update")).toEqual([{ status: "new", offer_cents: null, admin_notes: null }]);
  });

  it("points out a bad amount or status, keeps what was typed and saves nothing", async () => {
    const typed = { status: "paid", offer: "-5", admin_notes: "x" };
    const result = await actions.updateSellRequest(IDLE_FORM_STATE, formDataOf({ ...typed, id: ID }));
    expect(result).toMatchObject({ status: "error", code: "invalid", values: typed });
    expect(Object.keys(result.fieldErrors ?? {}).sort()).toEqual(["offer", "status"]);
    expect(database.queries).toEqual([]);
  });

  it("says so when the request was deleted in the meantime", async () => {
    database.answerWith({ data: [], error: null });
    const result = await actions.updateSellRequest(IDLE_FORM_STATE, formDataOf({ ...record, id: ID }));
    expect(result).toMatchObject({ status: "error", code: "failed", values: record });
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("deletes exactly the request named and returns to the list", async () => {
    await expect(actions.deleteSellRequest(IDLE_FORM_STATE, formDataOf({ id: ID }))).rejects.toThrow(
      "REDIRECT /admin/sell-requests?notice=sell-deleted",
    );
    const query = database.onlyQuery();
    expect(argsOf(query, "from")).toEqual(["sell_submissions"]);
    expect(query.map((call) => call.method)).toEqual(["from", "delete", "eq", "select"]);
    expect(argsOf(query, "eq")).toEqual(["id", ID]);
    // Nothing public comes from this table, so the public schedule's cache is left alone.
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });
});

describe("contact messages", () => {
  it.each([
    ["read", "Marked as read."],
    ["new", "Marked as new."],
    ["archived", "Marked as archived."],
  ])("marks a message as %s", async (status, message) => {
    const result = await actions.setMessageStatus(IDLE_FORM_STATE, formDataOf({ id: ID, status }));
    expect(result).toEqual({ status: "success", message });
    const query = database.onlyQuery();
    expect(argsOf(query, "from")).toEqual(["contact_messages"]);
    expect(argsOf(query, "update")).toEqual([{ status }]);
    expect(argsOf(query, "eq")).toEqual(["id", ID]);
  });

  it.each(["", "reviewing", "deleted", "Read", "read; drop table contact_messages"])(
    "refuses the status %j without asking the database",
    async (status) => {
      const result = await actions.setMessageStatus(IDLE_FORM_STATE, formDataOf({ id: ID, status }));
      expect(result).toMatchObject({ status: "error", code: "failed" });
      expect(database.queries).toEqual([]);
    },
  );

  it("deletes exactly the message named and returns to the list", async () => {
    await expect(actions.deleteMessage(IDLE_FORM_STATE, formDataOf({ id: ID }))).rejects.toThrow(
      "REDIRECT /admin/messages?notice=message-deleted",
    );
    const query = database.onlyQuery();
    expect(argsOf(query, "from")).toEqual(["contact_messages"]);
    expect(query.map((call) => call.method)).toEqual(["from", "delete", "eq", "select"]);
    expect(argsOf(query, "eq")).toEqual(["id", ID]);
  });
});
