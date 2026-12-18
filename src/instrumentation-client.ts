/**
 * Runs in the browser before the page becomes interactive (a Next.js file
 * convention). It starts the two optional services:
 *
 *   - Sentry (error reports), only when NEXT_PUBLIC_SENTRY_DSN is set, and
 *     only once the page has loaded and the browser is idle, so its library
 *     is never downloaded while the page itself is loading.
 *   - PostHog (analytics), only when a project token is set AND the visitor
 *     has accepted analytics. See src/lib/analytics/posthog-client.ts.
 *
 * With an empty environment this file does nothing and loads nothing.
 */
import { startAnalytics } from "@/lib/analytics/posthog-client";
import { features } from "@/lib/env";
import { needsFullPageLoad } from "@/lib/observability/security-headers";
import { whenIdle } from "@/lib/observability/when-idle";

type TransitionReporter = (url: string, navigationType: string) => void;
let reportTransition: TransitionReporter | undefined;

if (features.sentry) startSentryWhenIdle();

/**
 * Loads Sentry once the page is idle. An error nobody caught before then is
 * kept (at most a few) and also makes Sentry start straight away, so the
 * errors that matter most, the ones during start-up, are still reported.
 */
function startSentryWhenIdle() {
  const early: unknown[] = [];
  let requested = false;

  const onError = (event: ErrorEvent) => keep(event.error);
  const onRejection = (event: PromiseRejectionEvent) => keep(event.reason);
  function keep(error: unknown) {
    // A cross-origin "Script error." has no error object and nothing useful in it.
    if (error === undefined || error === null) return;
    if (early.length < 5) early.push(error);
    start();
  }
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);

  const cancelIdle = whenIdle(start);

  function start() {
    if (requested) return;
    requested = true;
    cancelIdle();
    import("@/lib/observability/sentry-client")
      .then((sentry) => {
        sentry.startSentryClient();
        // Sentry now watches for uncaught errors itself.
        window.removeEventListener("error", onError);
        window.removeEventListener("unhandledrejection", onRejection);
        for (const error of early.splice(0)) sentry.captureEarlyError(error);
        reportTransition = sentry.captureRouterTransitionStart;
      })
      .catch(() => {
        // The site works the same without error reporting.
        window.removeEventListener("error", onError);
        window.removeEventListener("unhandledrejection", onRejection);
      });
  }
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
 * 2. Sentry uses it to time page changes, once it has started.
 */
export function onRouterTransitionStart(url: string, navigationType: "push" | "replace" | "traverse") {
  if (features.clerk && needsFullPageLoad(window.location.pathname, url, window.location.origin)) {
    if (navigationType === "replace") window.location.replace(url);
    else window.location.assign(url);
    return;
  }
  reportTransition?.(url, navigationType);
}
