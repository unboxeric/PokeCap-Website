/**
 * Sentry in the browser. This file is only ever loaded through a dynamic
 * import (from src/instrumentation-client.ts once the page is idle, or from
 * report.ts when an error screen shows), and only when NEXT_PUBLIC_SENTRY_DSN
 * is set, so without a DSN no Sentry code reaches the visitor at all.
 *
 * There is deliberately no session replay here: a replay records the screen,
 * including what people type into the forms.
 */
import * as Sentry from "@sentry/nextjs";
import { SENTRY_TUNNEL_PATH, sharedSentryOptions } from "./sentry-options";

let started = false;

export function startSentryClient() {
  if (started) return;
  started = true;
  Sentry.init({
    ...sharedSentryOptions(),
    // Send reports to our own server (which forwards them), so ad blockers do not drop them.
    tunnel: { path: SENTRY_TUNNEL_PATH },
    // Link a browser request to its server half, but only for our own pages
    // and actions: /ingest is passed on to PostHog and must not carry Sentry's headers.
    tracePropagationTargets: [/^\/(?!ingest\/|monitoring)/],
  });
}

/** Tells Sentry that a page-to-page navigation started, so it can time it. */
export function captureRouterTransitionStart(url: string, navigationType: string) {
  Sentry.captureRouterTransitionStart(url, navigationType);
}

/** Reports an error caught by one of our error screens (see report.ts). */
export function captureError(error: unknown, tags: Record<string, string>) {
  Sentry.captureException(error, { tags });
}

/**
 * Reports an error that nobody caught, which happened before Sentry was
 * started (Sentry waits for the page to be idle; see instrumentation-client.ts).
 */
export function captureEarlyError(error: unknown) {
  Sentry.captureException(error, { mechanism: { type: "onerror", handled: false } });
}
