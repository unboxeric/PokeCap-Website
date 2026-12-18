import type { ErrorEvent, Log } from "@sentry/nextjs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { scrubSpan } from "@/lib/observability/scrub";

/**
 * Sentry is optional. Without NEXT_PUBLIC_SENTRY_DSN nothing is reported and
 * the Sentry library is never loaded; with it, reports carry only our own
 * short labels and go through the scrubbers.
 */

const VISITOR_EMAIL = "ash.ketchum+cards@mail.example.com";
const COOKIE = "__session=eyJhbGciOiJSUzI1NiJ9.clerk-session-value";

type Span = Parameters<typeof scrubSpan>[0];
const span = (name: string, attributes: Record<string, unknown>) => ({ name, attributes }) as unknown as Span;

const { captureException, captureRequestError, sentryLoaded } = vi.hoisted(() => ({
  captureException: vi.fn(),
  captureRequestError: vi.fn(),
  sentryLoaded: vi.fn(),
}));
vi.mock("@sentry/nextjs", () => {
  sentryLoaded();
  return {
    captureException: (...args: unknown[]) => captureException(...args),
    captureRequestError: (...args: unknown[]) => captureRequestError(...args),
    init: vi.fn(),
  };
});

describe("with no Sentry address (DSN) configured", () => {
  async function load(dsn: string) {
    vi.resetModules();
    sentryLoaded.mockClear();
    captureException.mockClear();
    captureRequestError.mockClear();
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", dsn);
    const report = await import("@/lib/observability/report");
    const options = await import("@/lib/observability/sentry-options");
    const instrumentation = await import("@/instrumentation");
    return { ...report, ...options, instrumentation };
  }
  /**
   * For the "nothing happens" checks: give any stray asynchronous work a few
   * turns of the event loop to show itself. (With no DSN, reportError returns
   * before it schedules anything, so there is nothing to wait for.)
   */
  const settle = async () => {
    for (let turn = 0; turn < 5; turn += 1) await new Promise((resolve) => setTimeout(resolve, 0));
  };
  /**
   * For the "it was reported" checks: wait for the report itself. reportError
   * loads Sentry with a dynamic import (in this browser-like test setup,
   * ./sentry-client, which loads the Sentry mock and sentry-options), and after
   * vi.resetModules() Vitest has to load and run those modules afresh. On a
   * busy machine that takes longer than any fixed number of event-loop turns,
   * which is what made this file fail now and then. Waiting for the call also
   * means no report can arrive late and land in the next test.
   */
  const reported = () => vi.waitFor(() => expect(captureException).toHaveBeenCalled(), { timeout: 5000 });

  afterEach(() => {
    vi.resetModules();
  });

  it("reporting an error does nothing, and the Sentry library is not even loaded", async () => {
    const { reportError, sentryDsn } = await load("");
    expect(sentryDsn).toBeUndefined();
    expect(() => reportError(new Error("boom"), { boundary: "route" })).not.toThrow();
    await settle();
    expect(sentryLoaded).not.toHaveBeenCalled();
    expect(captureException).not.toHaveBeenCalled();
  });

  it("treats a DSN made only of spaces as not set", async () => {
    const { reportError, sentryDsn } = await load("   ");
    expect(sentryDsn).toBeUndefined();
    reportError(new Error("boom"));
    await settle();
    expect(captureException).not.toHaveBeenCalled();
  });

  it("the server start-up hook and the request-error hook do nothing either", async () => {
    const { instrumentation } = await load("");
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    await expect(instrumentation.register()).resolves.toBeUndefined();
    await instrumentation.onRequestError(
      new Error("boom"),
      { path: "/sell", method: "POST", headers: { cookie: COOKIE } },
      { routerKind: "App Router", routePath: "/sell", routeType: "action", renderSource: "react-server-components" } as never,
    );
    expect(sentryLoaded).not.toHaveBeenCalled();
    expect(captureRequestError).not.toHaveBeenCalled();
  });

  it("with a DSN, an error is reported with our short labels and nothing else", async () => {
    const { reportError, sentryDsn } = await load("https://key@o1.ingest.sentry.io/42");
    expect(sentryDsn).toBe("https://key@o1.ingest.sentry.io/42");
    const error = new Error("boom");
    reportError(error, { boundary: "route", digest: "1234567890" });
    await reported();
    await settle();
    expect(captureException).toHaveBeenCalledTimes(1);
    expect(captureException).toHaveBeenCalledWith(error, { tags: { boundary: "route", digest: "1234567890" } });
  });

  it("with a DSN, leaves out labels that were not given", async () => {
    const { reportError } = await load("https://key@o1.ingest.sentry.io/42");
    reportError("just text");
    await reported();
    expect(captureException).toHaveBeenCalledWith("just text", { tags: {} });
  });

  it("never throws, even when Sentry itself fails", async () => {
    const { reportError } = await load("https://key@o1.ingest.sentry.io/42");
    captureException.mockImplementationOnce(() => {
      throw new Error("sentry is down");
    });
    expect(() => reportError(new Error("boom"))).not.toThrow();
    // The failure happens later, inside the dynamic import's promise: wait for
    // it, so it happens while this test is still running, not during a later one.
    await reported();
    await settle();
  });

  it("reads the short code Next.js gives a server error, and nothing else as one", async () => {
    const { errorDigest } = await load("");
    expect(errorDigest(Object.assign(new Error("x"), { digest: "1234567890" }))).toBe("1234567890");
    for (const value of [new Error("x"), { digest: "" }, { digest: 42 }, { digest: null }, null, undefined, "digest", 7]) {
      expect(errorDigest(value)).toBeUndefined();
    }
  });

  it("tells Sentry to collect nothing personal by itself, and to run every report through the scrubbers", async () => {
    const { sharedSentryOptions, SENTRY_TUNNEL_PATH, ERROR_SAMPLE_RATE } = await load("https://key@o1.ingest.sentry.io/42");
    const options = sharedSentryOptions();
    expect(options.dsn).toBe("https://key@o1.ingest.sentry.io/42");
    expect(options.dataCollection).toMatchObject({
      userInfo: false,
      cookies: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
      databaseQueryData: false,
    });
    const allowed = (options.dataCollection.httpHeaders as { request: { allow: string[] } }).request.allow;
    expect(allowed).not.toContain("cookie");
    expect(allowed).not.toContain("authorization");
    expect(allowed.some((name) => /forwarded|ip/.test(name))).toBe(false);
    expect((options.dataCollection.httpHeaders as { response: unknown }).response).toBe(false);

    // The hooks are the scrubbers themselves.
    expect(options.beforeSend({ type: undefined, user: { email: VISITOR_EMAIL } } as ErrorEvent)).toEqual({
      type: undefined,
    });
    expect(options.beforeBreadcrumb({ category: "ui.input" })).toBeNull();
    expect(options.beforeSendLog({ level: "info", message: VISITOR_EMAIL } as unknown as Log).message).toBe("[email]");
    expect(options.beforeSendSpan(span("GET /a?b=1", {})).name).toBe("GET /a");

    expect(ERROR_SAMPLE_RATE).toBe(1);
    expect(options.tracesSampleRate).toBeGreaterThan(0);
    expect(options.tracesSampleRate).toBeLessThanOrEqual(1);
    expect(SENTRY_TUNNEL_PATH).toBe("/monitoring");
  });
});
