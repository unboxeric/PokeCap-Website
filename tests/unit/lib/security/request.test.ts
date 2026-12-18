import { afterEach, describe, expect, it, vi } from "vitest";

/** Who is calling, and whether a request comes from this site (src/lib/security/request.ts). */

const requestHeaders = vi.hoisted(() => ({ current: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => requestHeaders.current }));

async function load(siteUrl = "https://pokecap.ca") {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", siteUrl);
  return import("@/lib/security/request");
}

afterEach(() => {
  requestHeaders.current = new Headers();
});

describe("the client address used for rate limiting", () => {
  it("prefers the address the platform reports", async () => {
    const { ipFromHeaders } = await load();
    expect(ipFromHeaders(new Headers({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" }))).toBe(
      "203.0.113.7",
    );
  });

  it("otherwise uses the first address of the forwarded list, which the platform sets", async () => {
    const { ipFromHeaders } = await load();
    expect(ipFromHeaders(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1, 10.0.0.2" }))).toBe("203.0.113.7");
    expect(ipFromHeaders(new Headers({ "x-forwarded-for": "  2001:db8::1  " }))).toBe("2001:db8::1");
  });

  it("trims spaces", async () => {
    const { ipFromHeaders } = await load();
    expect(ipFromHeaders(new Headers({ "x-real-ip": "  203.0.113.7 " }))).toBe("203.0.113.7");
  });

  it("falls back to the forwarded list when the platform header is blank", async () => {
    const { ipFromHeaders } = await load();
    expect(ipFromHeaders(new Headers({ "x-real-ip": "  ", "x-forwarded-for": "203.0.113.7" }))).toBe("203.0.113.7");
  });

  it("puts callers with no address at all into one shared bucket rather than leaving them unlimited", async () => {
    const { ipFromHeaders } = await load();
    expect(ipFromHeaders(new Headers())).toBe("unknown");
    expect(ipFromHeaders(new Headers({ "x-forwarded-for": "" }))).toBe("unknown");
    expect(ipFromHeaders(new Headers({ "x-forwarded-for": " , 203.0.113.7" }))).toBe("unknown");
  });

  it("ignores headers a visitor could add themselves", async () => {
    const { ipFromHeaders } = await load();
    expect(
      ipFromHeaders(new Headers({ "x-client-ip": "1.1.1.1", forwarded: "for=1.1.1.1", "cf-connecting-ip": "1.1.1.1" })),
    ).toBe("unknown");
  });

  it("reads the headers of the current request", async () => {
    const { getClientIp } = await load();
    requestHeaders.current = new Headers({ "x-real-ip": "203.0.113.9" });
    expect(await getClientIp()).toBe("203.0.113.9");
  });
});

describe("checking that a request comes from this site", () => {
  const request = (headers: Record<string, string>) =>
    new Request("https://pokecap.ca/api/thing", { method: "POST", headers });

  it("accepts a request whose origin is the host it was sent to", async () => {
    const { isSameOrigin } = await load();
    expect(isSameOrigin(request({ origin: "https://preview.example.app", host: "preview.example.app" }))).toBe(true);
  });

  it("accepts a request from the site's own configured address", async () => {
    const { isSameOrigin } = await load("https://pokecap.ca");
    expect(isSameOrigin(request({ origin: "https://pokecap.ca", host: "internal-host:3000" }))).toBe(true);
  });

  it("uses the forwarded host when a proxy sits in front", async () => {
    const { isSameOrigin } = await load();
    expect(
      isSameOrigin(request({ origin: "https://shop.example.app", host: "10.0.0.5", "x-forwarded-host": "shop.example.app" })),
    ).toBe(true);
  });

  it.each([
    ["another site", "https://evil.example"],
    ["a look-alike that ends in our name", "https://evil-pokecap.ca"],
    ["a look-alike that starts with our name", "https://pokecap.ca.evil.example"],
    ["our name on another port", "https://pokecap.ca:8443"],
    ["the literal 'null' origin of a sandboxed page", "null"],
    ["something that is not an address", "not a url"],
  ])("refuses a request from %s", async (_what, origin) => {
    const { isSameOrigin } = await load("https://pokecap.ca");
    expect(isSameOrigin(request({ origin, host: "pokecap.ca" }))).toBe(false);
  });

  it("leaves requests without an Origin header (webhooks, curl) to their own authentication", async () => {
    const { isSameOrigin } = await load();
    expect(isSameOrigin(request({ host: "pokecap.ca" }))).toBe(true);
  });
});

describe("comparing two secrets", () => {
  it("is true only for identical text", async () => {
    const { safeEqual } = await load();
    expect(safeEqual("whsec_abc123", "whsec_abc123")).toBe(true);
    expect(safeEqual("", "")).toBe(true);
    expect(safeEqual("whsec_abc123", "whsec_abc124")).toBe(false);
    expect(safeEqual("Whsec_abc123", "whsec_abc123")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(safeEqual("abcd", "abc")).toBe(false);
    expect(safeEqual("abc", "")).toBe(false);
    expect(safeEqual("é", "é")).toBe(false);
  });
});
