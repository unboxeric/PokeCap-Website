/**
 * Sentry on the edge runtime. The site does not run any code there today
 * (src/proxy.ts runs on Node.js), but Next.js can load instrumentation in both
 * runtimes, so this keeps error reporting working if that ever changes.
 * Loaded by src/instrumentation.ts, and only when NEXT_PUBLIC_SENTRY_DSN is set.
 */
import * as Sentry from "@sentry/nextjs";
import { SENTRY_TUNNEL_PATH, sharedSentryOptions } from "@/lib/observability/sentry-options";

Sentry.init({
  ...sharedSentryOptions(),
  // Never add Sentry's tracing headers to calls to other companies.
  tracePropagationTargets: [],
  integrations: [Sentry.serveTunnelIntegration({ path: SENTRY_TUNNEL_PATH })],
});
