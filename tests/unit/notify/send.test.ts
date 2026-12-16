import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Sending the notice (src/lib/notify/send.ts). It must never hold up or fail
 * the visitor's submit, and must never log what the visitor typed or the key.
 */

const mocks = vi.hoisted(() => ({ after: vi.fn() }));
vi.mock("next/server", () => ({ after: (task: () => unknown) => mocks.after(task) }));

const ID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";
const KEY = "re_SECRETKEY123";
const VISITOR = { name: "Ash Ketchum", email: "ash@example.com" };

async function load(env: Record<string, string>) {
  vi.resetModules();
  for (const name of ["RESEND_API_KEY", "NOTIFY_EMAIL", "NOTIFY_FROM_EMAIL"]) vi.stubEnv(name, "");
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return import("@/lib/notify/send");
}

let fetchMock: ReturnType<typeof vi.fn>;
let log: ReturnType<typeof vi.spyOn>;
/** The tasks handed to after(), run by the test when it likes. */
let scheduled: (() => unknown)[];

beforeEach(() => {
  scheduled = [];
  mocks.after.mockReset().mockImplementation((task: () => unknown) => scheduled.push(task));
  fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("notifyOwner", () => {
  it("does nothing at all when notices are not configured", async () => {
    const { notifyOwner, ownerNoticesEnabled } = await load({});
    expect(ownerNoticesEnabled()).toBe(false);
    notifyOwner({ form: "sell", id: ID, ...VISITOR });
    expect(mocks.after).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends after the response, as plain text, with the fixed subject and visitor text only in the body", async () => {
    const { notifyOwner, ownerNoticesEnabled } = await load({ RESEND_API_KEY: KEY, NOTIFY_EMAIL: "owner@pokecap.ca" });
    expect(ownerNoticesEnabled()).toBe(true);

    notifyOwner({ form: "contact", id: ID, ...VISITOR });
    // Nothing is sent while the visitor is waiting.
    expect(fetchMock).not.toHaveBeenCalled();
    await scheduled[0]!();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Bearer ${KEY}`);
    expect(headers["Idempotency-Key"]).toBe(`pokecap-contact-${ID}`);
    expect(JSON.stringify(headers)).not.toContain(VISITOR.name);
    expect(JSON.stringify(headers)).not.toContain(VISITOR.email);

    const body = JSON.parse(init.body as string) as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(["from", "subject", "text", "to"]);
    expect(body.subject).toBe("New message on PokeCap");
    expect(body.to).toEqual(["owner@pokecap.ca"]);
    expect(body.text).toContain(VISITOR.name);
    expect(body.text).toContain(`/admin/messages/${ID}`);
  });

  it("logs only a status code when Resend refuses, never the visitor's details or the key", async () => {
    fetchMock.mockResolvedValue(new Response('{"message":"ash@example.com is invalid"}', { status: 422 }));
    const { notifyOwner } = await load({ RESEND_API_KEY: KEY, NOTIFY_EMAIL: "owner@pokecap.ca" });
    notifyOwner({ form: "sell", id: ID, ...VISITOR });
    await expect(scheduled[0]!()).resolves.toBeUndefined();

    expect(log).toHaveBeenCalledWith("[notify] owner email not sent", { form: "sell", status: 422 });
    const logged = JSON.stringify(log.mock.calls);
    for (const secret of [KEY, VISITOR.name, VISITOR.email]) expect(logged).not.toContain(secret);
  });

  it("never throws when the network fails or times out", async () => {
    const { notifyOwner } = await load({ RESEND_API_KEY: KEY, NOTIFY_EMAIL: "owner@pokecap.ca" });

    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    notifyOwner({ form: "sell", id: ID, ...VISITOR });
    await expect(scheduled[0]!()).resolves.toBeUndefined();
    expect(log).toHaveBeenLastCalledWith("[notify] owner email not sent", { form: "sell", reason: "network" });

    fetchMock.mockRejectedValueOnce(new DOMException("The operation timed out.", "TimeoutError"));
    notifyOwner({ form: "contact", id: null, ...VISITOR });
    await expect(scheduled[1]!()).resolves.toBeUndefined();
    expect(log).toHaveBeenLastCalledWith("[notify] owner email not sent", { form: "contact", reason: "timeout" });
  });

  it("does not throw when it cannot schedule the email", async () => {
    mocks.after.mockImplementation(() => {
      throw new Error("after() outside a request");
    });
    const { notifyOwner } = await load({ RESEND_API_KEY: KEY, NOTIFY_EMAIL: "owner@pokecap.ca" });
    expect(() => notifyOwner({ form: "sell", id: ID, ...VISITOR })).not.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
