/**
 * Where PostHog lives, and how the site reaches it.
 *
 * The browser never calls PostHog directly. It calls this site at /ingest and
 * next.config.ts forwards those requests (a "reverse proxy"). That keeps the
 * Content-Security-Policy tight (no outside hosts) and stops ad blockers from
 * silently dropping the numbers of people who agreed to analytics.
 *
 * Pure functions, no imports: used by next.config.ts and by the browser code.
 */

/** The path on this site that forwards to PostHog. Also excluded from src/proxy.ts. */
export const ANALYTICS_PROXY_PATH = "/ingest";

const DEFAULT_API_ORIGIN = "https://us.i.posthog.com";

export interface PosthogHosts {
  /** Receives events, for example https://us.i.posthog.com */
  api: string;
  /** Serves PostHog's static files, for example https://us-assets.i.posthog.com */
  assets: string;
  /** The PostHog website the owner signs in to, for example https://us.posthog.com */
  ui: string;
}

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1"]);

/**
 * Works out the three PostHog addresses from NEXT_PUBLIC_POSTHOG_HOST.
 * PostHog Cloud has a US and an EU region; anything else is treated as a
 * self-hosted PostHog that serves everything from one address. A value that
 * is not a valid https address falls back to the US region (plain http is
 * accepted only for a PostHog running on this computer, for local testing).
 */
export function resolvePosthogHosts(configuredHost: string | undefined): PosthogHosts {
  let api = DEFAULT_API_ORIGIN;
  try {
    const url = new URL(configuredHost?.trim() || DEFAULT_API_ORIGIN);
    const isLocal = url.protocol === "http:" && LOCAL_HOSTNAMES.has(url.hostname);
    if (url.protocol === "https:" || isLocal) api = url.origin;
  } catch {
    // Keep the default.
  }

  const region = /^https:\/\/(us|eu)\.i\.posthog\.com$/.exec(api)?.[1];
  if (region) {
    return { api, assets: `https://${region}-assets.i.posthog.com`, ui: `https://${region}.posthog.com` };
  }
  return { api, assets: api, ui: api };
}

/**
 * The rewrite rules for next.config.ts. Order matters: the two specific
 * rules must come before the catch-all.
 *
 * A rewrite passes the browser's request headers on to PostHog, and that would
 * include cookies. Visitors have none on this site, but a signed-in owner has
 * Clerk's sign-in cookies, and those must never reach another company. So a
 * request that carries any cookie is simply not forwarded (it gets a 404 and
 * that one batch of numbers is lost). The browser code also asks for cookies
 * to be left off these requests in the first place: see posthog-client.ts.
 */
export function posthogProxyRewrites(configuredHost: string | undefined) {
  const { api, assets } = resolvePosthogHosts(configuredHost);
  const missing = [{ type: "header" as const, key: "cookie" }];
  return [
    { source: `${ANALYTICS_PROXY_PATH}/static/:path*`, destination: `${assets}/static/:path*`, missing },
    { source: `${ANALYTICS_PROXY_PATH}/array/:path*`, destination: `${assets}/array/:path*`, missing },
    { source: `${ANALYTICS_PROXY_PATH}/:path*`, destination: `${api}/:path*`, missing },
  ];
}
