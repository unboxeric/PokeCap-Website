import { beforeEach, describe, expect, it, vi } from "vitest";
import { IDLE_FORM_STATE } from "@/lib/forms/form-state";
import { PURGE_CONFIRMATION } from "@/lib/admin/retention";

/**
 * Deleting submissions past the keeping period (src/lib/admin/data-actions.ts).
 * A public endpoint: it must check the admin, rate limit, need the
 * confirmation, and delete only by a date filter it builds itself.
 */

const mocks = vi.hoisted(() => ({
  getAdminSession: vi.fn(),
  isAdminPreview: vi.fn(),
  rateLimit: vi.fn(),
  refresh: vi.fn(),
  database: null as unknown,
}));
vi.mock("@/lib/auth/session", () => ({
  getAdminSession: () => mocks.getAdminSession(),
  isAdminPreview: () => mocks.isAdminPreview(),
}));
vi.mock("@/lib/security/rate-limit", () => ({ rateLimit: (...args: unknown[]) => mocks.rateLimit(...args) }));
vi.mock("@/lib/supabase/admin", () => ({ getAdminSupabase: () => mocks.database }));
vi.mock("next/cache", () => ({ refresh: () => mocks.refresh() }));

const { deleteSubmissionsPastRetention } = await import("@/lib/admin/data-actions");

const ADMIN = { userId: "user_owner", isAuthenticated: true, isAdmin: true, role: "admin" };

type Call = { method: string; args: unknown[] };
type Answer = { count: number | null; error: { code?: string; message?: string } | null };

/** A stand-in database that records each query's calls and answers per table. */
function fakeDatabase(answers: Record<string, Answer>) {
  const queries: Record<string, Call[]> = {};
  return {
    queries,
    client: {
      from(table: string) {
        const calls: Call[] = [];
        queries[table] = calls;
        const builder: Record<string, unknown> = {};
        for (const method of ["delete", "lt", "eq", "select"]) {
          builder[method] = (...args: unknown[]) => {
            calls.push({ method, args });
            return builder;
          };
        }
        builder.then = (resolve: (value: Answer) => unknown) => Promise.resolve(answers[table]).then(resolve);
        return builder;
      },
    },
  };
}

function confirmed(extra: Record<string, string> = {}) {
  const form = new FormData();
  form.set("confirm", PURGE_CONFIRMATION);
  for (const [name, value] of Object.entries(extra)) form.set(name, value);
  return form;
}

beforeEach(() => {
  mocks.getAdminSession.mockReset().mockResolvedValue(ADMIN);
  mocks.isAdminPreview.mockReset().mockReturnValue(false);
  mocks.rateLimit.mockReset().mockResolvedValue({ success: true, retryAfter: 0 });
  mocks.refresh.mockReset();
  mocks.database = null;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("deleting submissions past the keeping period", () => {
  it("refuses anybody who is not a signed-in admin, before touching anything", async () => {
    const database = fakeDatabase({});
    mocks.database = database.client;
    mocks.getAdminSession.mockResolvedValue(null);
    const result = await deleteSubmissionsPastRetention(IDLE_FORM_STATE, confirmed());
    expect(result.status).toBe("error");
    expect(mocks.rateLimit).not.toHaveBeenCalled();
    expect(database.queries).toEqual({});
  });

  it("rate limits by the admin's id in the admin bucket", async () => {
    mocks.rateLimit.mockResolvedValue({ success: false, retryAfter: 30 });
    const result = await deleteSubmissionsPastRetention(IDLE_FORM_STATE, confirmed());
    expect(mocks.rateLimit).toHaveBeenCalledWith("admin", "user_owner");
    expect(result).toMatchObject({ status: "error", code: "rate_limited" });
  });

  it("deletes nothing without the confirmation the hold button sends", async () => {
    const database = fakeDatabase({});
    mocks.database = database.client;
    const result = await deleteSubmissionsPastRetention(IDLE_FORM_STATE, new FormData());
    expect(result.status).toBe("error");
    expect(database.queries).toEqual({});
  });

  it("says so when the database is not connected", async () => {
    const result = await deleteSubmissionsPastRetention(IDLE_FORM_STATE, confirmed());
    expect(result).toMatchObject({ status: "error", code: "not_connected" });
  });

  it("deletes by date only, with a cutoff worked out on the server, and reports the counts", async () => {
    const database = fakeDatabase({
      sell_submissions: { count: 3, error: null },
      contact_messages: { count: 1, error: null },
    });
    mocks.database = database.client;
    const before = Date.now();
    // Whatever the browser adds is ignored: no id, table or date is read from the form.
    const result = await deleteSubmissionsPastRetention(
      IDLE_FORM_STATE,
      confirmed({ id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11", cutoff: "2999-01-01", table: "vending_events" }),
    );

    expect(result).toEqual({ status: "success", message: "Deleted 3 sell requests and 1 message older than two years." });
    expect(Object.keys(database.queries).sort()).toEqual(["contact_messages", "sell_submissions"]);

    const sell = database.queries.sell_submissions!;
    expect(sell[0]).toEqual({ method: "delete", args: [{ count: "exact" }] });
    expect(sell.slice(1).map((call) => [call.method, call.args[0]])).toEqual([
      ["lt", "created_at"],
      ["lt", "updated_at"],
    ]);
    const messages = database.queries.contact_messages!;
    expect(messages.slice(1).map((call) => [call.method, call.args[0]])).toEqual([["lt", "created_at"]]);

    // About two years before now.
    const cutoff = new Date(sell[1]!.args[1] as string).getTime();
    const twoYears = 2 * 365 * 24 * 3600 * 1000;
    expect(before - cutoff).toBeGreaterThan(twoYears - 3 * 24 * 3600 * 1000);
    expect(before - cutoff).toBeLessThan(twoYears + 3 * 24 * 3600 * 1000);
    expect(messages[1]!.args[1]).toBe(sell[1]!.args[1]);
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("says plainly when nothing was old enough", async () => {
    mocks.database = fakeDatabase({
      sell_submissions: { count: 0, error: null },
      contact_messages: { count: 0, error: null },
    }).client;
    const result = await deleteSubmissionsPastRetention(IDLE_FORM_STATE, confirmed());
    expect(result).toEqual({ status: "success", message: "Nothing was older than two years, so nothing was deleted." });
  });

  it("reports a half-done delete honestly and logs only the error code", async () => {
    mocks.database = fakeDatabase({
      sell_submissions: { count: 2, error: null },
      contact_messages: { count: null, error: { code: "57014", message: "canceling statement" } },
    }).client;
    const result = await deleteSubmissionsPastRetention(IDLE_FORM_STATE, confirmed());
    expect(result.status).toBe("error");
    expect(result.message).toContain("Deleted 2 sell requests, but the messages could not be deleted.");
  });
});
