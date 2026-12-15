/**
 * Sentry on the server (Node.js). Loaded once by src/instrumentation.ts, and
 * only when NEXT_PUBLIC_SENTRY_DSN is set.
 */
import * as Sentry from "@sentry/nextjs";
import { SENTRY_TUNNEL_PATH, sharedSentryOptions } from "@/lib/observability/sentry-options";

Sentry.init({
  ...sharedSentryOptions(),
  // The server only calls other companies (the database, the rate limiter, PostHog).
  // None of them should receive Sentry's tracing headers.
  tracePropagationTargets: [],
  integrations: [
    // Answers the browser's reports at /monitoring and passes them on to Sentry.
    Sentry.serveTunnelIntegration({ path: SENTRY_TUNNEL_PATH }),
    // Sends the server's console.warn and console.error lines to Sentry Logs.
    Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] }),
  ],
});
