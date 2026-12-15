/**
 * Central, typed access to environment variables.
 *
 * The site is built to run in "demo mode" when a service has no keys yet:
 * each integration exposes a boolean below, and callers must check it before
 * using the service. Nothing here throws at import time, so builds succeed
 * with an empty environment.
 *
 * Public values (NEXT_PUBLIC_*) are inlined into the browser bundle by Next.js
 * and must be referenced literally, which is why they are spelled out.
 */

const clean = (value: string | undefined) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

/**
 * Where the site lives. An explicit NEXT_PUBLIC_SITE_URL wins (set it once a
 * custom domain is connected). Otherwise, on Vercel, production uses the
 * project's production address and every preview uses its own address, so
 * links and payment return URLs always point back at the deployment in use.
 */
function resolveSiteUrl(): string {
  const explicit = clean(process.env.NEXT_PUBLIC_SITE_URL);
  if (explicit) return explicit.replace(/\/+$/, "");
  const production = clean(process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL);
  const deployment = clean(process.env.NEXT_PUBLIC_VERCEL_URL);
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === "production" && production) return `https://${production}`;
  if (deployment) return `https://${deployment}`;
  return "http://localhost:3000";
}

export const publicEnv = {
  siteUrl: resolveSiteUrl(),
  storeMode: (clean(process.env.NEXT_PUBLIC_STORE_MODE) === "live" ? "live" : "preview") as "live" | "preview",
  clerkPublishableKey: clean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY),
  supabaseUrl: clean(process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabasePublishableKey:
    clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ?? clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  posthogKey: clean(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN) ?? clean(process.env.NEXT_PUBLIC_POSTHOG_KEY),
  posthogHost: clean(process.env.NEXT_PUBLIC_POSTHOG_HOST) ?? "https://us.i.posthog.com",
  sentryDsn: clean(process.env.NEXT_PUBLIC_SENTRY_DSN),
} as const;

/** Which integrations have the keys they need. Safe to read on the client. */
export const features = {
  clerk: Boolean(publicEnv.clerkPublishableKey),
  supabase: Boolean(publicEnv.supabaseUrl && publicEnv.supabasePublishableKey),
  posthog: Boolean(publicEnv.posthogKey),
  sentry: Boolean(publicEnv.sentryDsn),
  /** "live" lets shoppers pay; "preview" shows the catalogue with checkout closed. */
  checkoutOpen: publicEnv.storeMode === "live",
} as const;
