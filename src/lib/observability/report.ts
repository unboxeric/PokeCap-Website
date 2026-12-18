/**
 * Report an error to Sentry from anywhere (browser or server).
 *
 * Does nothing without NEXT_PUBLIC_SENTRY_DSN. The Sentry library is loaded
 * on demand, so pages that never hit an error never download it for this.
 * Never throws: reporting a problem must not cause a second one.
 *
 * Pass only the error itself and short labels. Never pass what a visitor
 * typed into a form.
 */
import { features } from "@/lib/env";

export interface ErrorReportContext {
  /** Where it was caught, for example "route" or "root-layout". Becomes a tag in Sentry. */
  boundary?: string;
  /** The short code Next.js gives a server error, which also appears in the server logs. */
  digest?: string;
}

export function reportError(error: unknown, context: ErrorReportContext = {}): void {
  if (!features.sentry) return;
  const tags = {
    ...(context.boundary ? { boundary: context.boundary } : {}),
    ...(context.digest ? { digest: context.digest } : {}),
  };

  if (typeof window === "undefined") {
    // On the server Sentry was started by src/instrumentation.ts.
    import("@sentry/nextjs")
      .then((Sentry) => Sentry.captureException(error, { tags }))
      .catch(() => {
        // Sentry could not be loaded. Nothing more to do.
      });
    return;
  }

  // In the browser Sentry starts only once the page is idle (see
  // src/instrumentation-client.ts). An error screen may come first, so make
  // sure it is running before reporting.
  import("./sentry-client")
    .then((sentry) => {
      sentry.startSentryClient();
      sentry.captureError(error, tags);
    })
    .catch(() => {
      // Sentry could not be loaded (offline, blocked). Nothing more to do.
    });
}

/** The "digest" Next.js attaches to errors that happened on the server, if this error has one. */
export function errorDigest(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("digest" in error)) return undefined;
  return typeof error.digest === "string" && error.digest.length > 0 ? error.digest : undefined;
}
