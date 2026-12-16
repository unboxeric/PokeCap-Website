import { describe, expect, it } from "vitest";
import {
  PRIVATE_ROUTES,
  SIGN_IN_ROUTES,
  clerkFrontendApiHost,
  isSignInAreaPath,
  needsFullPageLoad,
  publicContentSecurityPolicy,
  securityHeaderRules,
  signInContentSecurityPolicy,
} from "@/lib/observability/security-headers";

/** The security headers next.config.ts sends with every page (src/lib/observability/security-headers.ts). */

/** "example.clerk.accounts.dev$" in base64, as Clerk writes its publishable keys. */
const TEST_KEY = `pk_test_${btoa("example.clerk.accounts.dev$")}`;
const LIVE_KEY = `pk_live_${btoa("clerk.pokecap.ca$")}`;

/** A policy as a map from directive to its values. */
function parse(policy: string): Record<string, string[]> {
  const directives: Record<string, string[]> = {};
  for (const part of policy.split(";")) {
    const [name, ...values] = part.trim().split(/\s+/);
    if (name) directives[name] = values;
  }
  return directives;
}

const production = { isDev: false } as const;
const development = { isDev: true } as const;

const headerOf = (rule: { headers: { key: string; value: string }[] } | undefined, key: string) =>
  rule?.headers.find((header) => header.key === key)?.value;

describe("the policy for public pages", () => {
  const policy = parse(publicContentSecurityPolicy(production));

  it("can never be put in a frame by another site", () => {
    expect(policy["frame-ancestors"]).toEqual(["'none'"]);
  });

  it("allows no plug-ins or embedded objects", () => {
    expect(policy["object-src"]).toEqual(["'none'"]);
  });

  it("frames nothing itself", () => {
    expect(policy["frame-src"]).toEqual(["'none'"]);
  });

  it("loads scripts, styles, fonts and connections from this site only", () => {
    expect(policy["default-src"]).toEqual(["'self'"]);
    expect(policy["script-src"]).toEqual(["'self'", "'unsafe-inline'"]);
    expect(policy["connect-src"]).toEqual(["'self'"]);
    expect(policy["font-src"]).toEqual(["'self'"]);
    expect(policy["style-src"]).toEqual(["'self'", "'unsafe-inline'"]);
    expect(policy["worker-src"]).toEqual(["'self'"]);
  });

  it("sends forms to this site only and keeps <base> on this site", () => {
    expect(policy["form-action"]).toEqual(["'self'"]);
    expect(policy["base-uri"]).toEqual(["'self'"]);
  });

  it("names no outside host at all: not Clerk, PostHog, Sentry or Supabase", () => {
    const text = publicContentSecurityPolicy(production);
    expect(text).not.toMatch(/https?:|\*|clerk|posthog|sentry|supabase|cloudflare/i);
  });

  it("stays free of Clerk's hosts even when sign-in is switched on", () => {
    const withClerk = publicContentSecurityPolicy({ isDev: false, clerkPublishableKey: TEST_KEY });
    expect(withClerk).toBe(publicContentSecurityPolicy(production));
    expect(withClerk).not.toMatch(/clerk|cloudflare/i);
  });

  it("never allows eval() in production", () => {
    expect(publicContentSecurityPolicy(production)).not.toContain("unsafe-eval");
    expect(publicContentSecurityPolicy({ isDev: false, upgradeInsecureRequests: true })).not.toContain("unsafe-eval");
  });

  it("allows eval() and the analytics debug script under `next dev` only, and only for scripts", () => {
    const dev = parse(publicContentSecurityPolicy(development));
    expect(dev["script-src"]).toEqual(["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://va.vercel-scripts.com"]);
    expect(policy["script-src"]).not.toContain("https://va.vercel-scripts.com");
    expect({ ...dev, "script-src": policy["script-src"] }).toEqual(policy);
  });

  it("allows pictures from this site, the stylesheet and memory, and from nowhere else", () => {
    expect(policy["img-src"]).toEqual(["'self'", "data:", "blob:"]);
    expect(policy["media-src"]).toEqual(["'self'", "blob:"]);
  });

  it("asks browsers to upgrade to HTTPS only when told to (deployed sites)", () => {
    expect(policy).not.toHaveProperty("upgrade-insecure-requests");
    const upgraded = publicContentSecurityPolicy({ isDev: false, upgradeInsecureRequests: true });
    expect(parse(upgraded)["upgrade-insecure-requests"]).toEqual([]);
    expect(upgraded.endsWith("upgrade-insecure-requests")).toBe(true);
  });

  it("is well formed: no empty directive, no stray separators", () => {
    const text = publicContentSecurityPolicy(production);
    expect(text).not.toMatch(/;;|; ;|,|\n|undefined|null/);
    for (const [name, values] of Object.entries(policy)) {
      expect(name).toMatch(/^[a-z-]+$/);
      expect(values.length, name).toBeGreaterThan(0);
    }
  });
});

describe("reading the Clerk host out of a publishable key", () => {
  it("finds the host in a test key and in a live key", () => {
    expect(clerkFrontendApiHost(TEST_KEY)).toBe("example.clerk.accounts.dev");
    expect(clerkFrontendApiHost(LIVE_KEY)).toBe("clerk.pokecap.ca");
    expect(clerkFrontendApiHost(`  ${TEST_KEY}  `)).toBe("example.clerk.accounts.dev");
  });

  it("lower-cases the host", () => {
    expect(clerkFrontendApiHost(`pk_live_${btoa("Clerk.PokeCap.CA$")}`)).toBe("clerk.pokecap.ca");
  });

  it.each([
    ["no key", undefined],
    ["an empty key", ""],
    ["a secret key", `sk_test_${btoa("example.clerk.accounts.dev$")}`],
    ["a key with no prefix", btoa("example.clerk.accounts.dev$")],
    ["a key that is not base64", "pk_test_!!!!"],
    ["a key without the closing dollar sign", `pk_test_${btoa("example.clerk.accounts.dev")}`],
    ["a host with no dot", `pk_test_${btoa("localhost$")}`],
    ["an empty host", `pk_test_${btoa("$")}`],
    ["a host with a path", `pk_test_${btoa("evil.example/path$")}`],
    ["a host with a port", `pk_test_${btoa("evil.example:8443$")}`],
    ["a wildcard", `pk_test_${btoa("*.example.com$")}`],
    ["a bare wildcard", `pk_test_${btoa("*$")}`],
    ["a host followed by another source", `pk_test_${btoa("a.example https://evil.example$")}`],
    ["a host followed by a new directive", `pk_test_${btoa("a.example; script-src *$")}`],
    ["a host with a quote keyword", `pk_test_${btoa("'unsafe-eval'$")}`],
    ["a host with a line break", `pk_test_${btoa("a.example\nb.example$")}`],
    ["a scheme instead of a host", `pk_test_${btoa("https://evil.example$")}`],
    ["an IP address", `pk_test_${btoa("192.168.0.1$")}`],
  ])("gives nothing for %s, so a bad value cannot smuggle rules into the policy", (_what, key) => {
    expect(clerkFrontendApiHost(key)).toBeNull();
    expect(signInContentSecurityPolicy({ isDev: false, clerkPublishableKey: key })).toBeNull();
  });
});

describe("the policy for /sign-in and /admin", () => {
  const signIn = parse(signInContentSecurityPolicy({ isDev: false, clerkPublishableKey: TEST_KEY })!);
  const base = parse(publicContentSecurityPolicy(production));

  it("does not exist without a valid Clerk key: those pages keep the public policy", () => {
    expect(signInContentSecurityPolicy(production)).toBeNull();
    expect(signInContentSecurityPolicy({ isDev: false, clerkPublishableKey: "pk_test_nonsense" })).toBeNull();
  });

  it("adds exactly this Clerk instance and the robot check, and nothing wider", () => {
    expect(signIn["script-src"]).toEqual([
      "'self'",
      "'unsafe-inline'",
      "https://example.clerk.accounts.dev",
      "https://challenges.cloudflare.com",
    ]);
    expect(signIn["frame-src"]).toEqual(["https://challenges.cloudflare.com"]);
    expect(signIn["img-src"]).toEqual([...base["img-src"]!, "https://img.clerk.com"]);
    expect(signIn["worker-src"]).toEqual(["'self'", "blob:"]);
  });

  it("still cannot be framed, still allows no objects and still sends forms only to this site", () => {
    expect(signIn["frame-ancestors"]).toEqual(["'none'"]);
    expect(signIn["object-src"]).toEqual(["'none'"]);
    expect(signIn["form-action"]).toEqual(["'self'"]);
    expect(signIn["base-uri"]).toEqual(["'self'"]);
    expect(signIn["default-src"]).toEqual(["'self'"]);
  });

  it("uses no wildcard and no plain http anywhere", () => {
    const text = signInContentSecurityPolicy({ isDev: false, clerkPublishableKey: TEST_KEY })!;
    expect(text).not.toMatch(/\*|http:/);
  });

  it("never allows eval() in production, and allows it under `next dev`", () => {
    expect(signInContentSecurityPolicy({ isDev: false, clerkPublishableKey: TEST_KEY })).not.toContain("unsafe-eval");
    expect(signInContentSecurityPolicy({ isDev: true, clerkPublishableKey: TEST_KEY })).toContain("'unsafe-eval'");
  });

  it("lets a development key report to Clerk's telemetry, and a live key talk to Clerk only", () => {
    expect(signIn["connect-src"]).toEqual([
      "'self'",
      "https://example.clerk.accounts.dev",
      "https://clerk-telemetry.com",
    ]);
    const live = parse(signInContentSecurityPolicy({ isDev: false, clerkPublishableKey: LIVE_KEY })!);
    expect(live["connect-src"]).toEqual(["'self'", "https://clerk.pokecap.ca"]);
    expect(live["script-src"]).toContain("https://clerk.pokecap.ca");
  });

  it("does not leak Clerk's hosts into the public policy built afterwards", () => {
    signInContentSecurityPolicy({ isDev: false, clerkPublishableKey: TEST_KEY });
    expect(publicContentSecurityPolicy(production)).not.toMatch(/clerk|cloudflare/);
  });
});

describe("the header rules handed to Next.js", () => {
  const rules = securityHeaderRules({ isDev: false, clerkPublishableKey: TEST_KEY });
  const [everyRoute] = rules;

  it("starts with a rule for every address, carrying the public policy", () => {
    expect(everyRoute?.source).toBe("/:path*");
    expect(headerOf(everyRoute, "Content-Security-Policy")).toBe(publicContentSecurityPolicy(production));
  });

  it("sends the standard hardening headers with every page", () => {
    expect(headerOf(everyRoute, "X-Content-Type-Options")).toBe("nosniff");
    expect(headerOf(everyRoute, "X-Frame-Options")).toBe("DENY");
    expect(headerOf(everyRoute, "Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headerOf(everyRoute, "Cross-Origin-Opener-Policy")).toBe("same-origin");
    const hsts = headerOf(everyRoute, "Strict-Transport-Security")!;
    expect(Number(/max-age=(\d+)/.exec(hsts)?.[1])).toBeGreaterThanOrEqual(31_536_000);
    expect(hsts).toContain("includeSubDomains");
  });

  it("switches off the browser features the site never uses, payments included", () => {
    const permissions = headerOf(everyRoute, "Permissions-Policy")!;
    for (const feature of ["camera", "microphone", "geolocation", "payment", "usb"]) {
      expect(permissions).toContain(`${feature}=()`);
    }
  });

  it("gives Clerk's policy to /sign-in and /admin only, after the general rule so that it wins", () => {
    const withClerk = rules.filter((rule) => /clerk/.test(headerOf(rule, "Content-Security-Policy") ?? ""));
    expect(withClerk.map((rule) => rule.source)).toEqual(["/sign-in/:path*", "/admin/:path*"]);
    for (const rule of withClerk) {
      expect(rules.indexOf(rule)).toBeGreaterThan(rules.indexOf(everyRoute!));
      expect(headerOf(rule, "Content-Security-Policy")).toBe(
        signInContentSecurityPolicy({ isDev: false, clerkPublishableKey: TEST_KEY }),
      );
      // A sign-in pop-up (Google and the like) has to be able to talk back to the page.
      expect(headerOf(rule, "Cross-Origin-Opener-Policy")).toBe("same-origin-allow-popups");
    }
  });

  it("keeps the API, sign-in and admin out of caches and search engines", () => {
    const privateRules = rules.filter((rule) => headerOf(rule, "Cache-Control") === "no-store");
    expect(privateRules.map((rule) => rule.source)).toEqual(["/api/:path*", "/sign-in/:path*", "/admin/:path*"]);
    for (const rule of privateRules) expect(headerOf(rule, "X-Robots-Tag")).toBe("noindex");
    expect([...PRIVATE_ROUTES]).toEqual(["/api/:path*", ...SIGN_IN_ROUTES]);
  });

  it("does not mark public pages as uncacheable or hidden from search", () => {
    expect(headerOf(everyRoute, "Cache-Control")).toBeUndefined();
    expect(headerOf(everyRoute, "X-Robots-Tag")).toBeUndefined();
  });

  it("has no Clerk rule at all without a Clerk key, in demo mode", () => {
    const demo = securityHeaderRules(production);
    expect(demo.map((rule) => rule.source)).toEqual(["/:path*", "/api/:path*", "/sign-in/:path*", "/admin/:path*"]);
    expect(JSON.stringify(demo)).not.toMatch(/clerk|cloudflare/i);
    expect(demo.filter((rule) => headerOf(rule, "Content-Security-Policy") !== undefined)).toHaveLength(1);
  });

  it("allows eval() nowhere in production and everywhere a policy is set under `next dev`", () => {
    expect(JSON.stringify(rules)).not.toContain("unsafe-eval");
    const dev = securityHeaderRules({ isDev: true, clerkPublishableKey: TEST_KEY });
    for (const rule of dev) {
      const policy = headerOf(rule, "Content-Security-Policy");
      if (policy !== undefined) expect(policy).toContain("'unsafe-eval'");
    }
  });

  it("puts every header value on one line", () => {
    for (const rule of rules) {
      for (const header of rule.headers) expect(header.value).not.toMatch(/[\r\n]/);
    }
  });
});

describe("knowing the owner's area", () => {
  it.each(["/sign-in", "/sign-in/", "/sign-in/factor-one", "/admin", "/admin/schedule", "/admin/messages/abc"])(
    "counts %s as part of it",
    (pathname) => {
      expect(isSignInAreaPath(pathname)).toBe(true);
    },
  );

  it.each(["/", "/sell", "/contact", "/administrator", "/admins", "/sign-in-help", "/guides/admin", "/api/admin"])(
    "does not count %s",
    (pathname) => {
      expect(isSignInAreaPath(pathname)).toBe(false);
    },
  );

  const ORIGIN = "https://pokecap.ca";

  it("asks for a real page load when going from a public page into the owner's area", () => {
    expect(needsFullPageLoad("/", "/sign-in", ORIGIN)).toBe(true);
    expect(needsFullPageLoad("/contact", "/admin/messages?status=new", ORIGIN)).toBe(true);
    expect(needsFullPageLoad("/", "https://pokecap.ca/admin", ORIGIN)).toBe(true);
  });

  it("does not ask for one inside the owner's area, between public pages, or when leaving", () => {
    expect(needsFullPageLoad("/sign-in", "/admin", ORIGIN)).toBe(false);
    expect(needsFullPageLoad("/admin", "/admin/schedule", ORIGIN)).toBe(false);
    expect(needsFullPageLoad("/", "/sell", ORIGIN)).toBe(false);
    expect(needsFullPageLoad("/admin", "/", ORIGIN)).toBe(false);
  });

  it("leaves links to other sites, and addresses it cannot read, alone", () => {
    expect(needsFullPageLoad("/", "https://evil.example/admin", ORIGIN)).toBe(false);
    expect(needsFullPageLoad("/", "//evil.example/admin", ORIGIN)).toBe(false);
    expect(needsFullPageLoad("/", "http://pokecap.ca/admin", ORIGIN)).toBe(false);
    expect(needsFullPageLoad("/", "https://[bad", ORIGIN)).toBe(false);
  });
});
