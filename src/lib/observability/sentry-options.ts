/**
 * The Sentry settings shared by the browser, the server and the edge runtime.
 *
 * Sentry is entirely optional: without NEXT_PUBLIC_SENTRY_DSN nothing here is
 * ever passed to `Sentry.init`, and the Sentry library is not even loaded.
 *
 * Only type imports from Sentry here, so importing this file costs nothing.
 */
import type { BrowserOptions } from "@sentry/nextjs";
import { publicEnv } from "@/lib/env";
import { scrubBreadcrumb, scrubEvent, scrubLog, scrubSpan } from "./scrub";

type DataCollection = NonNullable<BrowserOptions["dataCollection"]>;

/**
 * Error reports go to this path on our own site, and the server passes them
 * on to Sentry. Ad blockers block Sentry's own address, so without this many
 * reports would never arrive. src/proxy.ts skips this path.
 */
export const SENTRY_TUNNEL_PATH = "/monitoring";

/** The address reports are sent to. Undefined means "Sentry is off". */
export const sentryDsn = publicEnv.sentryDsn;

const isProduction = process.env.NODE_ENV === "production";

/**
 * Sized for Sentry's free plan:
 * - every error is sent (a small site has few, and each one matters);
 * - 1 in 20 page loads and requests is timed ("tracing"). Raise it for more
 *   detail, lower it if the monthly allowance runs out. Local development
 *   times everything, so a test shows up straight away.
 */
export const ERROR_SAMPLE_RATE = 1;
export const TRACES_SAMPLE_RATE = isProduction ? 0.05 : 1;

/**
 * What Sentry may collect by itself. Sentry 11 collects everything unless
 * told otherwise, so each kind of data is switched off by name. Visitors type
 * names, email addresses and messages into the forms: none of that may leave.
 */
const dataCollection: DataCollection = {
  userInfo: false, // no IP address, no user record
  cookies: false,
  httpHeaders: {
    request: { allow: ["accept", "accept-language", "content-type", "referer", "user-agent"] },
    response: false,
  },
  httpBodies: [], // never a form submission or a Server Action's arguments
  urlQueryParams: false,
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false, // local variables can hold what a visitor typed
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
};

/** Options every runtime passes to `Sentry.init`. */
export function sharedSentryOptions() {
  return {
    dsn: sentryDsn,
    sampleRate: ERROR_SAMPLE_RATE,
    tracesSampleRate: TRACES_SAMPLE_RATE,
    dataCollection,
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSendLog: scrubLog,
    beforeSendSpan: scrubSpan,
  };
}
