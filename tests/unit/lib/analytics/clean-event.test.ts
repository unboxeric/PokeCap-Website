import type { CaptureResult } from "posthog-js";
import { describe, expect, it } from "vitest";
import { cleanAnalyticsEvent, isPrivatePath, safeEventProps } from "@/lib/analytics/clean-event";
import { ANALYTICS_PROXY_PATH, posthogProxyRewrites, resolvePosthogHosts } from "@/lib/analytics/posthog-hosts";

/** The last check on an analytics event before it leaves the browser, and where it is sent. */

const event = (properties: Record<string, unknown>, name = "$autocapture") =>
  ({ uuid: "018f-test", event: name, properties }) as unknown as CaptureResult;

describe("pages that are never counted", () => {
  it.each(["/admin", "/admin/", "/admin/messages", "/admin/sell-requests/abc", "/sign-in", "/sign-in/factor-one"])(
    "counts nothing on %s",
    (pathname) => {
      expect(isPrivatePath(pathname)).toBe(true);
      expect(cleanAnalyticsEvent(event({ $current_url: "x" }, "$pageview"), pathname)).toBeNull();
    },
  );

  it.each(["/", "/sell", "/contact", "/schedule", "/administrator", "/admins", "/sign-into", "/guides/admin"])(
    "counts %s, which only looks similar",
    (pathname) => {
      expect(isPrivatePath(pathname)).toBe(false);
      expect(cleanAnalyticsEvent(event({}), pathname)).not.toBeNull();
    },
  );

  it("passes on 'nothing to send' as nothing", () => {
    expect(cleanAnalyticsEvent(null, "/sell")).toBeNull();
  });
});

describe("what survives in an event", () => {
  it("removes anything a visitor typed, selected or copied", () => {
    const cleaned = cleanAnalyticsEvent(
      event({
        $input_value: "ash@example.com",
        $selected_content: "my address is 1 Main St",
        $copied_text: "613-555-0100",
        $event_type: "click",
      }),
      "/contact",
    );
    expect(cleaned?.properties).toEqual({ $event_type: "click" });
    expect(JSON.stringify(cleaned)).not.toMatch(/ash@example\.com|Main St|613-555/);
  });

  it("removes the value attribute from every element around a click", () => {
    const cleaned = cleanAnalyticsEvent(
      event({
        $elements: [
          { tag_name: "button", $el_text: "Send", attr__type: "submit", attr__value: "secret typed text" },
          { tag_name: "form", attr__action: "/contact", attr__value: "ash@example.com" },
        ],
      }),
      "/contact",
    );
    expect(cleaned?.properties.$elements).toEqual([
      { tag_name: "button", $el_text: "Send", attr__type: "submit" },
      { tag_name: "form", attr__action: "/contact" },
    ]);
    expect(JSON.stringify(cleaned)).not.toMatch(/secret typed text|ash@example\.com/);
  });

  it("keeps the ordinary facts of a click: which link or button, on which page", () => {
    const properties = {
      $event_type: "click",
      $current_url: "https://pokecap.ca/sell",
      $pathname: "/sell",
      $elements: [{ tag_name: "a", $el_text: "Sell us your cards", attr__href: "/sell" }],
    };
    expect(cleanAnalyticsEvent(event(properties), "/")?.properties).toEqual(properties);
  });

  it("keeps the event's own name and id", () => {
    const cleaned = cleanAnalyticsEvent(event({ topic: "show" }, "contact_submitted"), "/contact");
    expect(cleaned).toMatchObject({ event: "contact_submitted", uuid: "018f-test", properties: { topic: "show" } });
  });

  it("does not change the event it was given", () => {
    const original = event({ $input_value: "typed", $elements: [{ tag_name: "button", attr__value: "v" }] });
    const before = JSON.stringify(original);
    cleanAnalyticsEvent(original, "/sell");
    expect(JSON.stringify(original)).toBe(before);
  });

  it("copes with an element chain that is not what it expects", () => {
    expect(cleanAnalyticsEvent(event({ $elements: "nope" }), "/")?.properties.$elements).toBe("nope");
    expect(cleanAnalyticsEvent(event({ $elements: [null, "text", 3] }), "/")?.properties.$elements).toEqual([
      null,
      "text",
      3,
    ]);
    expect(cleanAnalyticsEvent(event({}), "/")?.properties).toEqual({});
  });
});

describe("the properties passed to track()", () => {
  it("keeps short facts: a topic, a count, a yes or no", () => {
    expect(safeEventProps({ topic: "show", cards: 240, has_link: true, none: false, zero: 0 })).toEqual({
      topic: "show",
      cards: 240,
      has_link: true,
      none: false,
      zero: 0,
    });
  });

  it("leaves out anything that looks like an email address", () => {
    expect(
      safeEventProps({ a: "ash@example.com", b: "write to ash@example.com please", c: "Ash.K+tag@Mail.Example.CO.UK" }),
    ).toEqual({});
  });

  it("leaves out anything long enough to be a sentence a visitor wrote", () => {
    expect(safeEventProps({ message: "x".repeat(81), label: "x".repeat(80) })).toEqual({ label: "x".repeat(80) });
  });

  it("leaves out empty values", () => {
    expect(safeEventProps({ a: null, b: undefined, c: "kept" })).toEqual({ c: "kept" });
  });

  it("gives an empty set for no properties at all", () => {
    expect(safeEventProps(undefined)).toEqual({});
    expect(safeEventProps({})).toEqual({});
  });

  it("does not confuse an at sign on its own with an address", () => {
    expect(safeEventProps({ where: "table @ show" })).toEqual({ where: "table @ show" });
  });
});

describe("where analytics is sent", () => {
  it("goes through this site's own /ingest path", () => {
    expect(ANALYTICS_PROXY_PATH).toBe("/ingest");
  });

  it("uses PostHog's US region unless told otherwise", () => {
    const us = { api: "https://us.i.posthog.com", assets: "https://us-assets.i.posthog.com", ui: "https://us.posthog.com" };
    expect(resolvePosthogHosts(undefined)).toEqual(us);
    expect(resolvePosthogHosts("")).toEqual(us);
    expect(resolvePosthogHosts("   ")).toEqual(us);
  });

  it("uses the EU region when configured", () => {
    expect(resolvePosthogHosts("https://eu.i.posthog.com")).toEqual({
      api: "https://eu.i.posthog.com",
      assets: "https://eu-assets.i.posthog.com",
      ui: "https://eu.posthog.com",
    });
    expect(resolvePosthogHosts(" https://eu.i.posthog.com/ ").api).toBe("https://eu.i.posthog.com");
  });

  it("serves everything from one address for a self-hosted PostHog", () => {
    expect(resolvePosthogHosts("https://stats.example.com/some/path")).toEqual({
      api: "https://stats.example.com",
      assets: "https://stats.example.com",
      ui: "https://stats.example.com",
    });
  });

  it.each(["http://stats.example.com", "javascript:alert(1)", "not a url", "ftp://eu.i.posthog.com", "//eu.i.posthog.com"])(
    "falls back to the US region for the unusable value %j",
    (value) => {
      expect(resolvePosthogHosts(value).api).toBe("https://us.i.posthog.com");
    },
  );

  it("accepts plain http only for a PostHog on this computer", () => {
    expect(resolvePosthogHosts("http://localhost:8010").api).toBe("http://localhost:8010");
    expect(resolvePosthogHosts("http://127.0.0.1:8010").api).toBe("http://127.0.0.1:8010");
    expect(resolvePosthogHosts("http://localhost.evil.example").api).toBe("https://us.i.posthog.com");
  });

  it("forwards /ingest to PostHog with the specific rules before the catch-all", () => {
    const rules = posthogProxyRewrites(undefined);
    expect(rules.map((rule) => [rule.source, rule.destination])).toEqual([
      ["/ingest/static/:path*", "https://us-assets.i.posthog.com/static/:path*"],
      ["/ingest/array/:path*", "https://us-assets.i.posthog.com/array/:path*"],
      ["/ingest/:path*", "https://us.i.posthog.com/:path*"],
    ]);
  });

  it("refuses to forward any request that carries a cookie, so the owner's sign-in never reaches PostHog", () => {
    for (const rule of posthogProxyRewrites("https://eu.i.posthog.com")) {
      expect(rule.missing).toEqual([{ type: "header", key: "cookie" }]);
    }
  });
});
