/**
 * The security headers sent with every page, built as plain data.
 *
 * next.config.ts calls `securityHeaderRules()` once at start-up. Everything
 * here is a pure function with no imports, so it can be unit tested and read
 * on its own.
 *
 * Why the Content-Security-Policy (CSP) is a fixed string and not a per-request
 * "nonce": a nonce forces every page to be rendered on each request, which
 * switches off Cache Components. A fixed policy keeps pages static and still
 * blocks scripts, frames and connections from any site we have not listed.
 */

export interface SecurityHeaderOptions {
  /** True under `next dev`. Development tooling needs eval(); production never gets it. */
  isDev: boolean;
  /** NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, when sign-in is switched on. */
  clerkPublishableKey?: string;
  /** Ask browsers to load everything over HTTPS. Only for deployed sites: it breaks http://localhost in some browsers. */
  upgradeInsecureRequests?: boolean;
}

export interface HeaderRule {
  source: string;
  headers: { key: string; value: string }[];
}

/** Routes that only the owner uses. Clerk's scripts are allowed here and nowhere else. */
export const SIGN_IN_ROUTES = ["/sign-in/:path*", "/admin/:path*"] as const;

/** The same two areas, as path prefixes. Keep in step with SIGN_IN_ROUTES. */
const SIGN_IN_PREFIXES = ["/sign-in", "/admin"] as const;

/** True for /sign-in, /admin and everything under them. */
export function isSignInAreaPath(pathname: string): boolean {
  return SIGN_IN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * A browser keeps the policy of the page it first loaded, even while Next.js
 * swaps pages in place. So a visitor who starts on a public page and follows
 * an in-app link to /sign-in or /admin would still be under the public policy,
 * and Clerk's sign-in form would be blocked.
 *
 * This answers "does this navigation need a real page load to pick up the
 * sign-in policy?": yes when it goes from outside that area to inside it, on
 * this site. src/instrumentation-client.ts acts on the answer.
 */
export function needsFullPageLoad(fromPathname: string, toUrl: string, origin: string): boolean {
  let target: URL;
  try {
    target = new URL(toUrl, origin);
  } catch {
    return false;
  }
  return target.origin === origin && isSignInAreaPath(target.pathname) && !isSignInAreaPath(fromPathname);
}

/** Routes that must never be stored by a cache or listed by a search engine. */
export const PRIVATE_ROUTES = ["/api/:path*", ...SIGN_IN_ROUTES] as const;

/** Cloudflare Turnstile: the "are you a robot" check Clerk shows on its sign-in form. */
const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";
/** Where Clerk serves profile pictures from. */
const CLERK_IMAGE_ORIGIN = "https://img.clerk.com";
/** Clerk's development instances (pk_test_ keys) report anonymous usage here. Live keys do not. */
const CLERK_TELEMETRY_ORIGIN = "https://clerk-telemetry.com";

const HOSTNAME = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/**
 * A Clerk publishable key is "pk_test_" or "pk_live_" followed by the address
 * of that Clerk instance's Frontend API in base64, ending in "$". This reads
 * the address back out, so the CSP can allow exactly that one host.
 *
 * Returns null for a missing or malformed key. The result is checked to be a
 * plain host name, so a bad value can never smuggle extra rules into the policy.
 */
export function clerkFrontendApiHost(publishableKey: string | undefined): string | null {
  const match = /^pk_(?:test|live)_([A-Za-z0-9+/_=-]+)$/.exec(publishableKey?.trim() ?? "");
  if (!match) return null;
  let decoded: string;
  try {
    decoded = atob(match[1].replace(/-/g, "+").replace(/_/g, "/"));
  } catch {
    return null;
  }
  if (!decoded.endsWith("$")) return null;
  const host = decoded.slice(0, -1).toLowerCase();
  return HOSTNAME.test(host) ? host : null;
}

type Directives = Record<string, string[]>;

function serialise(directives: Directives): string {
  return Object.entries(directives)
    .map(([name, values]) => (values.length > 0 ? `${name} ${values.join(" ")}` : name))
    .join("; ");
}

/**
 * The policy for the public pages: this site only.
 *
 * - 'unsafe-inline' for scripts is what Next.js needs when there is no nonce
 *   (it writes small inline scripts to start the page).
 * - 'unsafe-inline' for styles covers style="" attributes, which the
 *   animations and the CSS variables on cards rely on.
 * - Pictures and videos are this site's own files (public/cards, public/media
 *   and next/image). "data:" is for small pictures written straight into the
 *   stylesheet (the arrow on select boxes, image placeholders); "blob:" is for
 *   pictures and clips the page builds in memory (the canvas background).
 * - PostHog (/ingest) and Sentry (/monitoring) are reached through this site's
 *   own address, and the browser never talks to Supabase, so none of them
 *   needs an entry.
 * - The Liquid Glass filter is an inline <svg> referenced as url("#...") from
 *   the stylesheet. A same-page reference is not a download, so the policy
 *   does not restrict it.
 */
function publicDirectives({ isDev, upgradeInsecureRequests }: SecurityHeaderOptions): Directives {
  const directives: Directives = {
    "default-src": ["'self'"],
    // In dev, Vercel Analytics loads its debug script from its own host; in production it is served from /_vercel on our origin.
    "script-src": ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'", "https://va.vercel-scripts.com"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "media-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    "worker-src": ["'self'"],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  if (upgradeInsecureRequests) directives["upgrade-insecure-requests"] = [];
  return directives;
}

/** The public-page policy, as one header value. */
export function publicContentSecurityPolicy(options: SecurityHeaderOptions): string {
  return serialise(publicDirectives(options));
}

/**
 * The policy for /sign-in and /admin: the public policy plus what Clerk needs
 * to draw its sign-in form. Returns null when Clerk has no (valid) key, in
 * which case those routes simply keep the public policy.
 */
export function signInContentSecurityPolicy(options: SecurityHeaderOptions): string | null {
  const clerkHost = clerkFrontendApiHost(options.clerkPublishableKey);
  if (!clerkHost) return null;
  const clerkOrigin = `https://${clerkHost}`;
  const isTestKey = options.clerkPublishableKey?.trim().startsWith("pk_test_") ?? false;

  const directives = publicDirectives(options);
  directives["script-src"].push(clerkOrigin, TURNSTILE_ORIGIN);
  directives["connect-src"].push(clerkOrigin, ...(isTestKey ? [CLERK_TELEMETRY_ORIGIN] : []));
  directives["img-src"].push(CLERK_IMAGE_ORIGIN);
  directives["worker-src"].push("blob:");
  directives["frame-src"] = [TURNSTILE_ORIGIN];
  return serialise(directives);
}

/** Browser features the site never uses, switched off for it and for anything embedded in it. */
const PERMISSIONS_POLICY = [
  "accelerometer=()",
  "camera=()",
  "geolocation=()",
  "gyroscope=()",
  "magnetometer=()",
  "microphone=()",
  "payment=()",
  "usb=()",
].join(", ");

/**
 * The `headers()` rules for next.config.ts. Order matters: when two rules
 * match the same address and set the same header, Next.js keeps the later one,
 * so the general rule comes first and the narrower ones after it.
 */
export function securityHeaderRules(options: SecurityHeaderOptions): HeaderRule[] {
  const everyRoute: HeaderRule = {
    source: "/:path*",
    headers: [
      { key: "Content-Security-Policy", value: publicContentSecurityPolicy(options) },
      // Two years of "HTTPS only". Browsers ignore this header on plain http://localhost.
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      // Older browsers read this one; newer ones read frame-ancestors in the CSP. Both say "never in a frame".
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    ],
  };

  const signInPolicy = signInContentSecurityPolicy(options);
  const signInRoutes: HeaderRule[] = signInPolicy
    ? SIGN_IN_ROUTES.map((source) => ({
        source,
        headers: [
          { key: "Content-Security-Policy", value: signInPolicy },
          // Signing in with Google or similar can open a pop-up that has to talk back to this page.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      }))
    : [];

  const privateRoutes: HeaderRule[] = PRIVATE_ROUTES.map((source) => ({
    source,
    headers: [
      { key: "Cache-Control", value: "no-store" },
      { key: "X-Robots-Tag", value: "noindex" },
    ],
  }));

  return [everyRoute, ...signInRoutes, ...privateRoutes];
}
