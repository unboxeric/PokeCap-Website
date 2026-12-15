/**
 * Runs in the browser before the page becomes interactive (a Next.js file
 * convention). It starts the two optional services:
 *
 *   - Sentry (error reports), only when NEXT_PUBLIC_SENTRY_DSN is set.
 *   - PostHog (analytics), only when a project token is set AND the visitor
 *     has accepted analytics. See src/lib/analytics/posthog-client.ts.
 *
 * With an empty environment this file does nothing and loads nothing.
 */
import { startAnalytics } from "@/lib/analytics/posthog-client";
import { features } from "@/lib/env";
import { needsFullPageLoad } from "@/lib/observability/security-headers";

type TransitionReporter = (url: string, navigationType: string) => void;
let reportTransition: TransitionReporter | undefined;

if (features.sentry) {
  // Loaded on the side so the Sentry library never delays the first paint.
  import("@/lib/observability/sentry-client")
    .then((sentry) => {
      sentry.startSentryClient();
      reportTransition = sentry.captureRouterTransitionStart;
    })
    .catch(() => {
      // The site works the same without error reporting.
    });
}

try {
  startAnalytics();
} catch {
  // Analytics must never stop the page from starting.
}

/**
 * Next.js calls this at the start of every in-app navigation.
 *
 * 1. Going from a public page into /sign-in or /admin is turned into a real
 *    page load, so the browser picks up the security policy that allows
 *    Clerk's sign-in form (see needsFullPageLoad in security-headers.ts).
 *    Only matters when sign-in is switched on.
 * 2. Sentry uses it to time page changes.
 */
export function onRouterTransitionStart(url: string, navigationType: "push" | "replace" | "traverse") {
  if (features.clerk && needsFullPageLoad(window.location.pathname, url, window.location.origin)) {
    if (navigationType === "replace") window.location.replace(url);
    else window.location.assign(url);
    return;
  }
  reportTransition?.(url, navigationType);
}
