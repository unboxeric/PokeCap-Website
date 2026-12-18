import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { siteConfig } from "@/config/site";
import { eventSchema } from "@/lib/admin/event-schema";
import { sampleEvents } from "@/lib/schedule/sample";

/**
 * The public schedule (src/lib/schedule/queries.ts): what a visitor is given,
 * and above all what they are never given (drafts, finished events, the
 * "published" flag, a link that is not https).
 */

const cacheTag = vi.fn();
const cacheLife = vi.fn();
vi.mock("next/cache", () => ({ cacheTag: (tag: string) => cacheTag(tag), cacheLife: (life: string) => cacheLife(life) }));

const state = vi.hoisted(() => ({ isDevPreview: false, supabase: null as unknown }));
vi.mock("@/lib/env.server", () => ({
  get isDevPreview() {
    return state.isDevPreview;
  },
}));
vi.mock("@/lib/supabase/admin", () => ({ getAdminSupabase: () => state.supabase }));

const { SCHEDULE_TAG, getSchedule, listUpcomingEvents, toVendingEvent } = await import("@/lib/schedule/queries");

const row = {
  id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
  title: "Ottawa card show",
  venue: "Community Centre",
  city: "Ottawa",
  starts_on: "2026-12-20",
  ends_on: null as string | null,
  hours: "10am to 4pm",
  details: "Bring cards.",
  link: "https://example.com/show" as string | null,
};

/** A stand-in for the database client that records the query and answers with `result`. */
function fakeDatabase(result: { data: unknown; error: { code?: string; message?: string; details?: string } | null }) {
  const calls: { method: string; args: unknown[] }[] = [];
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "eq", "or", "order"]) {
    builder[method] = (...args: unknown[]) => {
      calls.push({ method, args });
      return builder;
    };
  }
  builder.limit = (...args: unknown[]) => {
    calls.push({ method: "limit", args });
    return Promise.resolve(result);
  };
  const from = vi.fn((table: string) => {
    calls.push({ method: "from", args: [table] });
    return builder;
  });
  return { client: { from }, calls };
}

beforeEach(() => {
  state.isDevPreview = false;
  state.supabase = null;
  vi.useFakeTimers({ toFake: ["Date"] });
  // 10:00 in Ottawa on 15 December 2026.
  vi.setSystemTime(new Date("2026-12-15T15:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("turning a database row into what a visitor sees", () => {
  it("renames the columns and passes the public details through", () => {
    expect(toVendingEvent(row)).toEqual({
      id: row.id,
      title: "Ottawa card show",
      venue: "Community Centre",
      city: "Ottawa",
      startsOn: "2026-12-20",
      endsOn: null,
      hours: "10am to 4pm",
      details: "Bring cards.",
      link: "https://example.com/show",
    });
  });

  it("hands over nothing but the public fields, even when the row carries more", () => {
    const extra = { ...row, published: false, created_at: "2026-01-01", updated_at: "2026-01-02", admin_notes: "x" };
    expect(Object.keys(toVendingEvent(extra)).sort()).toEqual(
      ["city", "details", "endsOn", "hours", "id", "link", "startsOn", "title", "venue"].sort(),
    );
  });

  it.each([
    "http://example.com/show",
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    " javascript:alert(1)",
    "javascript://https://example.com/%0Aalert(1)",
    "data:text/html,<script>alert(1)</script>",
    "//example.com/show",
    "/admin",
    "example.com/show",
    "HTTPS://example.com/show",
    " https://example.com/show",
    "",
  ])("checks the link again and drops %j, whatever the database holds", (link) => {
    expect(toVendingEvent({ ...row, link }).link).toBeNull();
  });

  // Attack: a row put into the database by hand (or by an older version of the editor) with sign-in details in
  // the link, or no website at all, would still be linked on the public page. The re-check must be as strict
  // as safeHttpsHref() in the admin area.
  it("drops an https link that carries sign-in details or names no website", () => {
    expect(toVendingEvent({ ...row, link: "https://user:secret@evil.example/" }).link).toBeNull();
    expect(toVendingEvent({ ...row, link: "https://" }).link).toBeNull();
  });

  it("keeps an event without a link as an event without a link", () => {
    expect(toVendingEvent({ ...row, link: null }).link).toBeNull();
  });

  it("passes on every link the schedule editor accepts", () => {
    for (const typed of ["https://example.com/show", "example.com/show", "https://www.example.co.uk/a?b=1#c"]) {
      const parsed = eventSchema.parse({ title: "Show", starts_on: "2026-12-20", link: typed });
      expect(toVendingEvent({ ...row, link: parsed.link }).link).toBe(parsed.link);
    }
  });
});

describe("the public schedule with no database connected", () => {
  it("is empty, so the page says no dates have been announced", async () => {
    expect(await getSchedule()).toEqual({ today: "2026-12-15", events: [] });
    expect(await listUpcomingEvents()).toEqual([]);
  });

  it("works out today in the business time zone, not in UTC", async () => {
    expect(siteConfig.timeZone).toBe("America/Toronto");
    // 03:00 UTC on the 16th is still 22:00 on the 15th in Ottawa.
    vi.setSystemTime(new Date("2026-12-16T03:00:00Z"));
    expect((await getSchedule()).today).toBe("2026-12-15");
    vi.setSystemTime(new Date("2026-12-16T05:00:00Z"));
    expect((await getSchedule()).today).toBe("2026-12-16");
  });

  it("is cached under the tag the admin actions clear after a change", async () => {
    await getSchedule();
    expect(SCHEDULE_TAG).toBe("schedule");
    expect(cacheTag).toHaveBeenCalledWith(SCHEDULE_TAG);
    expect(cacheLife).toHaveBeenCalledWith("hours");
  });
});

describe("the public schedule in the local preview", () => {
  beforeEach(() => {
    state.isDevPreview = true;
  });

  it("shows the two published sample events and never the draft", async () => {
    const { events } = await getSchedule();
    expect(events.map((event) => event.title)).toEqual([
      "Sample card show (example)",
      "Sample collectors weekend (example)",
    ]);
    expect(JSON.stringify(events)).not.toMatch(/draft/i);
  });

  it("leaves the 'published' flag behind", async () => {
    for (const event of (await getSchedule()).events) {
      expect(event).not.toHaveProperty("published");
      expect(Object.keys(event).sort()).toEqual(
        ["city", "details", "endsOn", "hours", "id", "link", "startsOn", "title", "venue"].sort(),
      );
    }
  });

  it("does not touch the database", async () => {
    const { client } = fakeDatabase({ data: [row], error: null });
    state.supabase = client;
    await getSchedule();
    expect(client.from).not.toHaveBeenCalled();
  });
});

describe("the sample schedule itself", () => {
  const events = sampleEvents("2026-12-15");

  it("is obviously made up: every title says so and every link goes to example.com", () => {
    for (const event of events) {
      expect(event.title).toMatch(/^Sample .*\(example\)$/);
      if (event.link !== null) expect(new URL(event.link).hostname).toBe("example.com");
      if (event.venue !== null) expect(event.venue).toMatch(/Example/);
      if (event.city !== null) expect(event.city).toBe("Sample City");
    }
  });

  it("has two published events still to come and one draft", () => {
    expect(events.filter((event) => event.published)).toHaveLength(2);
    expect(events.filter((event) => !event.published)).toHaveLength(1);
    for (const event of events) expect(event.startsOn > "2026-12-15").toBe(true);
  });

  it("moves with the day, across a year end, and never ends before it starts", () => {
    const later = sampleEvents("2026-12-25");
    expect(later.map((event) => event.startsOn)).toEqual(["2027-01-03", "2027-01-24", "2027-02-23"]);
    for (const event of later) {
      if (event.endsOn !== null) expect(event.endsOn >= event.startsOn).toBe(true);
    }
  });

  it("would pass the schedule editor's own rules", () => {
    for (const event of events) {
      const result = eventSchema.safeParse({
        title: event.title,
        starts_on: event.startsOn,
        ends_on: event.endsOn ?? "",
        hours: event.hours ?? "",
        venue: event.venue ?? "",
        city: event.city ?? "",
        details: event.details ?? "",
        link: event.link ?? "",
      });
      expect(result.success, event.title).toBe(true);
    }
  });
});

describe("the public schedule from the database", () => {
  it("asks only for published events and only for the public columns", async () => {
    const { client, calls } = fakeDatabase({ data: [row], error: null });
    state.supabase = client;
    await getSchedule();

    expect(calls.find((call) => call.method === "from")?.args).toEqual(["vending_events"]);
    const columns = String(calls.find((call) => call.method === "select")?.args[0]);
    expect(columns.split(",").map((column) => column.trim()).sort()).toEqual(
      ["city", "details", "ends_on", "hours", "id", "link", "starts_on", "title", "venue"].sort(),
    );
    expect(columns).not.toContain("*");
    expect(calls.find((call) => call.method === "eq")?.args).toEqual(["published", true]);
    // Never an unbounded read.
    expect(Number(calls.find((call) => call.method === "limit")?.args[0])).toBeLessThanOrEqual(100);
  });

  it("asks from yesterday on, then decides precisely itself, so the database's time zone does not matter", async () => {
    const { client, calls } = fakeDatabase({ data: [], error: null });
    state.supabase = client;
    await getSchedule();
    expect(String(calls.find((call) => call.method === "or")?.args[0])).toBe(
      "ends_on.gte.2026-12-14,and(ends_on.is.null,starts_on.gte.2026-12-14)",
    );
  });

  it("drops events that finished before today and keeps one that ends or happens today", async () => {
    const rows = [
      { ...row, id: "1", title: "Yesterday", starts_on: "2026-12-14" },
      { ...row, id: "2", title: "Ended yesterday", starts_on: "2026-12-12", ends_on: "2026-12-14" },
      { ...row, id: "3", title: "Ends today", starts_on: "2026-12-12", ends_on: "2026-12-15" },
      { ...row, id: "4", title: "Today", starts_on: "2026-12-15" },
      { ...row, id: "5", title: "Next week", starts_on: "2026-12-22" },
    ];
    state.supabase = fakeDatabase({ data: rows, error: null }).client;
    const { events, today } = await getSchedule();
    expect(today).toBe("2026-12-15");
    expect(events.map((event) => event.title)).toEqual(["Ends today", "Today", "Next week"]);
  });

  it("re-checks every link on the way out", async () => {
    const rows = [
      { ...row, id: "1", link: "javascript:alert(1)" },
      { ...row, id: "2", link: "http://example.com/" },
      { ...row, id: "3", link: "https://example.com/ok" },
    ];
    state.supabase = fakeDatabase({ data: rows, error: null }).client;
    expect((await getSchedule()).events.map((event) => event.link)).toEqual([null, null, "https://example.com/ok"]);
  });

  it("shows an empty schedule, not an error page, when the database cannot be read", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    state.supabase = fakeDatabase({
      data: null,
      error: { code: "42501", message: "permission denied", details: "row (secret details)" },
    }).client;
    expect(await getSchedule()).toEqual({ today: "2026-12-15", events: [] });
    // The log names the error code and message only, never the "details", which can quote a row.
    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(log.mock.calls)).toContain("42501");
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret details");
  });
});
