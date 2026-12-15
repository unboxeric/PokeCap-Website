import type { Breadcrumb, ErrorEvent, Log } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import {
  redactText,
  scrubBreadcrumb,
  scrubEvent,
  scrubLog,
  scrubSpan,
  scrubValue,
  stripQuery,
} from "@/lib/observability/scrub";

/**
 * What leaves the site in an error report (src/lib/observability/scrub.ts):
 * no email address, cookie, sign-in header, request body, form value or
 * "?..." part of an address, whatever the Sentry SDK collected.
 */

const VISITOR_EMAIL = "ash.ketchum+cards@mail.example.com";
const VISITOR_MESSAGE = "I have a binder of 240 cards in my attic";
const COOKIE = "__session=eyJhbGciOiJSUzI1NiJ9.clerk-session-value";
const BEARER = "Bearer sk_live_supersecrettoken";

type Span = Parameters<typeof scrubSpan>[0];
const span = (name: string, attributes: Record<string, unknown>) => ({ name, attributes }) as unknown as Span;

describe("redacting text", () => {
  it("replaces an email address wherever it appears", () => {
    expect(redactText(`Could not save for ${VISITOR_EMAIL}.`)).toBe("Could not save for [email].");
    expect(redactText("a@b.co, C.D@E-F.ORG and x_y%z@sub.domain.example")).toBe("[email], [email] and [email]");
  });

  it("leaves ordinary text alone, including an at sign that is not an address", () => {
    expect(redactText("TypeError: x is not a function @ line 3")).toBe("TypeError: x is not a function @ line 3");
    expect(redactText("")).toBe("");
  });

  it("caps very long text, so a pasted essay cannot ride along in an error", () => {
    const capped = redactText("x".repeat(5000));
    expect(capped.length).toBeLessThanOrEqual(2001);
    expect(capped.endsWith("…")).toBe(true);
    expect(redactText("x".repeat(2000))).toHaveLength(2000);
  });

  it("gives the same answer every time (the pattern keeps no position between calls)", () => {
    for (let turn = 0; turn < 4; turn += 1) expect(redactText(VISITOR_EMAIL)).toBe("[email]");
  });
});

describe("cutting the query off an address", () => {
  it.each([
    ["https://pokecap.ca/sell?email=ash@example.com", "https://pokecap.ca/sell"],
    ["https://pokecap.ca/sell#name=Ash", "https://pokecap.ca/sell"],
    ["/admin/messages?status=new&page=2", "/admin/messages"],
    ["/sell?a=1#b", "/sell"],
    ["/sell#b?a=1", "/sell"],
    ["https://pokecap.ca/sell", "https://pokecap.ca/sell"],
    ["?only=query", ""],
    ["", ""],
  ])("turns %j into %j", (url, expected) => {
    expect(stripQuery(url)).toBe(expected);
  });
});

describe("scrubbing free-form data", () => {
  it("redacts email addresses at any depth, in objects and lists", () => {
    expect(scrubValue({ a: [VISITOR_EMAIL, { b: `to ${VISITOR_EMAIL}` }], c: 3, d: null, e: true }, false)).toEqual({
      a: ["[email]", { b: "to [email]" }],
      c: 3,
      d: null,
      e: true,
    });
  });

  it.each([
    "password",
    "Passcode",
    "client_secret",
    "apiToken",
    "Authorization",
    "auth",
    "cookie",
    "Set-Cookie",
    "session_id",
    "signature",
    "credentials",
    "email",
    "userEmail",
    "phone",
    "address",
    "message",
    "body",
    "request_body_size",
    "formData",
    "input",
    "value",
    "query",
    "search",
    "ip",
    "client_ip",
    "remote-ip",
    "user.ip",
  ])("removes the value stored under the key %j, whatever it holds", (key) => {
    expect(scrubValue({ [key]: VISITOR_MESSAGE, kept: "ok" }, true)).toEqual({ [key]: "[removed]", kept: "ok" });
    expect(scrubValue({ outer: { [key]: { nested: VISITOR_MESSAGE } } }, true)).toEqual({
      outer: { [key]: "[removed]" },
    });
  });

  it.each(["status", "route", "boundary", "digest", "duration", "zip", "tip", "ipad", "method"])(
    "keeps the harmless key %j",
    (key) => {
      expect(scrubValue({ [key]: "ok" }, true)).toEqual({ [key]: "ok" });
    },
  );

  it("keeps values by key name when asked only to redact text", () => {
    expect(scrubValue({ message: "hello", email: VISITOR_EMAIL }, false)).toEqual({ message: "hello", email: "[email]" });
  });

  it("stops at a fixed depth instead of following a structure for ever", () => {
    type Nest = { next?: Nest; text: string };
    const deep: Nest = { text: VISITOR_EMAIL };
    let cursor = deep;
    for (let level = 0; level < 30; level += 1) {
      cursor.next = { text: VISITOR_EMAIL };
      cursor = cursor.next;
    }
    const cleaned = JSON.stringify(scrubValue(deep, false));
    expect(cleaned).toContain("[removed]");
    expect(cleaned).not.toContain("example.com");
  });

  it("survives a structure that contains itself", () => {
    const loop: Record<string, unknown> = { text: VISITOR_EMAIL };
    loop.self = loop;
    expect(() => scrubValue(loop, true)).not.toThrow();
  });

  it("does not change what it was given", () => {
    const original = { email: VISITOR_EMAIL, list: [VISITOR_EMAIL] };
    scrubValue(original, true);
    expect(original).toEqual({ email: VISITOR_EMAIL, list: [VISITOR_EMAIL] });
  });
});

describe("an error report", () => {
  /** A report as bad as an SDK could make it: everything personal that could be attached, attached. */
  function dirtyEvent(): ErrorEvent {
    return {
      type: undefined,
      event_id: "abc123",
      message: `Could not send to ${VISITOR_EMAIL}`,
      logentry: { message: `Insert failed for ${VISITOR_EMAIL}`, params: [VISITOR_EMAIL, VISITOR_MESSAGE] },
      user: { id: "user_2abc", email: VISITOR_EMAIL, ip_address: "203.0.113.7", username: "ash" },
      request: {
        url: `https://pokecap.ca/sell?email=${VISITOR_EMAIL}&q=charizard#name=Ash`,
        method: "POST",
        query_string: `email=${VISITOR_EMAIL}`,
        cookies: { __session: "clerk-session-value" },
        data: { name: "Ash Ketchum", email: VISITOR_EMAIL, description: VISITOR_MESSAGE },
        env: { REMOTE_ADDR: "203.0.113.7", SUPABASE_SECRET_KEY: "sb_secret_value" },
        headers: {
          Accept: "text/html",
          "Accept-Language": "en-CA",
          "Content-Type": "multipart/form-data",
          "User-Agent": "Mozilla/5.0",
          Host: "pokecap.ca",
          Referer: `https://pokecap.ca/contact?email=${VISITOR_EMAIL}`,
          Cookie: COOKIE,
          cookie: COOKIE,
          Authorization: BEARER,
          authorization: BEARER,
          "Proxy-Authorization": BEARER,
          "X-Forwarded-For": "203.0.113.7",
          "X-Real-IP": "203.0.113.7",
          "X-Clerk-Auth-Token": "clerk-token-value",
          "Next-Action": "action-id-value",
          Origin: "https://pokecap.ca",
        },
      },
      exception: {
        values: [
          {
            type: "Error",
            value: `duplicate key for ${VISITOR_EMAIL}`,
            stacktrace: {
              frames: [
                {
                  filename: "app/sell/page.js",
                  function: "submitSellRequest",
                  vars: { formData: { email: VISITOR_EMAIL, description: VISITOR_MESSAGE }, password: "hunter2" },
                  context_line: `  send("${VISITOR_EMAIL}");`,
                  pre_context: [`const to = "${VISITOR_EMAIL}";`],
                  post_context: [`// cc ${VISITOR_EMAIL}`],
                },
              ],
            },
          },
        ],
      },
      breadcrumbs: [
        { category: "ui.input", message: "input[name=email]", data: { value: VISITOR_EMAIL } },
        { category: "ui.click", message: `button[title="${VISITOR_EMAIL}"]` },
        {
          category: "fetch",
          data: { url: `/api/thing?email=${VISITOR_EMAIL}`, method: "POST", status_code: 500, request_body: VISITOR_MESSAGE },
        },
        { category: "navigation", data: { from: "/contact?topic=show", to: `/sell?prefill=${VISITOR_EMAIL}#x` } },
        { category: "console", message: `saved ${VISITOR_EMAIL}`, data: { arguments: [{ email: VISITOR_EMAIL }], logger: "console" } },
      ],
      extra: {
        formValues: { name: "Ash Ketchum", description: VISITOR_MESSAGE },
        note: `retry for ${VISITOR_EMAIL}`,
        cookie: COOKIE,
        attempt: 2,
      },
      contexts: { state: { lastEmailTried: VISITOR_EMAIL }, runtime: { name: "node", version: "22" } },
      tags: { boundary: "route", who: VISITOR_EMAIL },
    } as unknown as ErrorEvent;
  }

  const cleaned = scrubEvent(dirtyEvent());
  const sent = JSON.stringify(cleaned);

  it("carries no email address anywhere", () => {
    expect(sent).not.toContain("example.com");
    expect(sent).not.toMatch(/ash\.ketchum/i);
  });

  it("carries no cookie", () => {
    expect(sent).not.toContain("clerk-session-value");
    expect(sent).not.toContain("__session");
    expect(cleaned.request).not.toHaveProperty("cookies");
    expect(Object.keys(cleaned.request?.headers ?? {}).map((name) => name.toLowerCase())).not.toContain("cookie");
  });

  it("carries no sign-in header or token", () => {
    expect(sent).not.toContain("sk_live_supersecrettoken");
    expect(sent).not.toContain("clerk-token-value");
    expect(sent).not.toMatch(/authorization/i);
  });

  it("carries no request body and nothing a visitor typed into a form", () => {
    expect(cleaned.request).not.toHaveProperty("data");
    expect(sent).not.toContain(VISITOR_MESSAGE);
    expect(sent).not.toContain("Ash Ketchum");
    expect(sent).not.toContain("hunter2");
  });

  it("carries no query string and no server environment", () => {
    expect(cleaned.request?.url).toBe("https://pokecap.ca/sell");
    expect(cleaned.request).not.toHaveProperty("query_string");
    expect(cleaned.request).not.toHaveProperty("env");
    expect(sent).not.toContain("charizard");
    expect(sent).not.toContain("sb_secret_value");
  });

  it("carries no user record and no IP address", () => {
    expect(cleaned).not.toHaveProperty("user");
    expect(sent).not.toContain("203.0.113.7");
    expect(sent).not.toContain("user_2abc");
  });

  it("keeps only the headers that say nothing about who the visitor is", () => {
    expect(cleaned.request?.headers).toEqual({
      Accept: "text/html",
      "Accept-Language": "en-CA",
      "Content-Type": "multipart/form-data",
      "User-Agent": "Mozilla/5.0",
      Host: "pokecap.ca",
      Referer: "https://pokecap.ca/contact",
    });
  });

  it("keeps what is needed to fix the problem: the method, the error, where it happened and our own labels", () => {
    expect(cleaned.event_id).toBe("abc123");
    expect(cleaned.request?.method).toBe("POST");
    expect(cleaned.message).toBe("Could not send to [email]");
    expect(cleaned.logentry).toEqual({ message: "Insert failed for [email]" });
    const exception = cleaned.exception?.values?.[0];
    expect(exception).toMatchObject({ type: "Error", value: "duplicate key for [email]" });
    expect(exception?.stacktrace?.frames?.[0]).toEqual({
      filename: "app/sell/page.js",
      function: "submitSellRequest",
      context_line: '  send("[email]");',
      pre_context: ['const to = "[email]";'],
      post_context: ["// cc [email]"],
    });
    expect(cleaned.tags).toEqual({ boundary: "route", who: "[email]" });
    expect(cleaned.contexts?.runtime).toEqual({ name: "node", version: "22" });
    expect(cleaned.extra).toMatchObject({ attempt: 2, note: "retry for [email]" });
  });

  it("drops what was typed into a field from the trail, and tidies the rest", () => {
    expect(cleaned.breadcrumbs?.map((breadcrumb) => breadcrumb.category)).toEqual([
      "ui.click",
      "fetch",
      "navigation",
      "console",
    ]);
    const [click, fetched, navigation, logged] = cleaned.breadcrumbs!;
    expect(click?.message).toBe('button[title="[email]"]');
    expect(fetched?.data).toEqual({ url: "/api/thing", method: "POST", status_code: 500, request_body: "[removed]" });
    expect(navigation?.data).toEqual({ from: "/contact", to: "/sell" });
    expect(logged).toEqual({ category: "console", message: "saved [email]", data: { logger: "console" } });
  });

  it("copes with a report that has almost nothing in it", () => {
    expect(scrubEvent({ type: undefined } as ErrorEvent)).toEqual({ type: undefined });
    expect(scrubEvent({ type: undefined, request: {} } as ErrorEvent).request).toEqual({});
    expect(scrubEvent({ type: undefined, exception: { values: [{}] } } as ErrorEvent).exception).toEqual({ values: [{}] });
  });
});

describe("a breadcrumb on its own", () => {
  it("is dropped entirely when it records typing into a field", () => {
    expect(scrubBreadcrumb({ category: "ui.input", message: "input#email" })).toBeNull();
  });

  it("keeps a click, a page change and a request, without their query strings", () => {
    const breadcrumb: Breadcrumb = {
      category: "xhr",
      type: "http",
      data: { url: "https://pokecap.ca/api/x?token=abc#frag", method: "GET", status_code: 200 },
    };
    expect(scrubBreadcrumb(breadcrumb)).toEqual({
      category: "xhr",
      type: "http",
      data: { url: "https://pokecap.ca/api/x", method: "GET", status_code: 200 },
    });
  });

  it("does not change the breadcrumb it was given", () => {
    const breadcrumb: Breadcrumb = { category: "fetch", message: VISITOR_EMAIL, data: { url: "/a?b=1" } };
    scrubBreadcrumb(breadcrumb);
    expect(breadcrumb).toEqual({ category: "fetch", message: VISITOR_EMAIL, data: { url: "/a?b=1" } });
  });
});

describe("a log line", () => {
  it("loses email addresses in the message and sensitive attributes by name", () => {
    const log = {
      level: "error",
      message: `[forms] contact: could not save for ${VISITOR_EMAIL}`,
      attributes: { code: "23505", email: VISITOR_EMAIL, message: VISITOR_MESSAGE, detail: `row for ${VISITOR_EMAIL}` },
    } as unknown as Log;
    expect(scrubLog(log)).toEqual({
      level: "error",
      message: "[forms] contact: could not save for [email]",
      attributes: { code: "23505", email: "[removed]", message: "[removed]", detail: "row for [email]" },
    });
  });

  it("copes with a log line that has no attributes", () => {
    expect(scrubLog({ level: "info", message: "started" } as unknown as Log)).toEqual({ level: "info", message: "started" });
  });
});

describe("a timing record", () => {
  it("loses the query string and any email address from its name", () => {
    expect(scrubSpan(span(`GET /sell?email=${VISITOR_EMAIL}`, {})).name).toBe("GET /sell");
    expect(scrubSpan(span(`mail ${VISITOR_EMAIL}`, {})).name).toBe("mail [email]");
  });

  it("drops cookies, sign-in headers, query strings, bodies and anything that says who or where the visitor is", () => {
    const cleaned = scrubSpan(
      span("POST /contact", {
        "http.request.header.cookie": COOKIE,
        "http.response.header.set-cookie": COOKIE,
        "http.request.header.authorization": BEARER,
        "http.request.header.x-forwarded-for": "203.0.113.7",
        "http.request.header.x-clerk-auth-token": "clerk-token-value",
        "http.query": `email=${VISITOR_EMAIL}`,
        "url.query": `email=${VISITOR_EMAIL}`,
        "url.fragment": "name=Ash",
        "http.fragment": "name=Ash",
        "http.request.body.data": VISITOR_MESSAGE,
        "http.response.body.content": VISITOR_MESSAGE,
        "client.address": "203.0.113.7",
        "client.port": 51234,
        "user.email": VISITOR_EMAIL,
        "user.id": "user_2abc",
        "user.ip_address": "203.0.113.7",
        "net.peer.ip": "203.0.113.7",
        "net.sock.peer.addr": "203.0.113.7",
        "network.peer.address": "203.0.113.7",
        "http.client_ip": "203.0.113.7",
      }),
    );
    expect(cleaned.attributes).toEqual({});
  });

  it("keeps the facts that describe the request, with addresses cut at the question mark", () => {
    const cleaned = scrubSpan(
      span("GET /schedule", {
        "http.method": "GET",
        "http.response.status_code": 200,
        "http.route": "/schedule",
        "url.full": `https://pokecap.ca/schedule?from=${VISITOR_EMAIL}#top`,
        "http.target": "/schedule?x=1",
        "http.request.header.user-agent": "Mozilla/5.0",
        "http.request.header.referer": "https://pokecap.ca/contact?topic=show",
        "sentry.op": "http.server",
        "db.statement": `select 1 -- ${VISITOR_EMAIL}`,
        list: [`/a?b=${VISITOR_EMAIL}`, "plain"],
        measured: { value: `/sell?x=${VISITOR_EMAIL}`, unit: "none" },
      }),
    );
    expect(cleaned.attributes).toEqual({
      "http.method": "GET",
      "http.response.status_code": 200,
      "http.route": "/schedule",
      "url.full": "https://pokecap.ca/schedule",
      "http.target": "/schedule",
      "http.request.header.user-agent": "Mozilla/5.0",
      "http.request.header.referer": "https://pokecap.ca/contact",
      "sentry.op": "http.server",
      "db.statement": "select 1 -- [email]",
      list: ["/a", "plain"],
      measured: { value: "/sell", unit: "none" },
    });
  });

  it("copes with a record that has no details", () => {
    expect(scrubSpan({ name: "render" } as unknown as Span)).toEqual({ name: "render", attributes: {} });
  });
});
