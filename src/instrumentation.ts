/**
 * Server start-up hook (a Next.js file convention). It switches on error
 * monitoring, and does nothing at all when NEXT_PUBLIC_SENTRY_DSN is not set:
 * the Sentry library is only loaded inside the checks below.
 */
import type { Instrumentation } from "next";
import { features } from "@/lib/env";

export async function register() {
  if (!features.sentry) return;
  if (process.env.NEXT_RUNTIME === "nodejs") await import("../sentry.server.config");
  if (process.env.NEXT_RUNTIME === "edge") await import("../sentry.edge.config");
}

/**
 * Called by Next.js for every error thrown while rendering a page or running
 * a Server Action or Route Handler. Reports it to Sentry (request bodies and
 * cookies are never included: see src/lib/observability/sentry-options.ts).
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (!features.sentry) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(error, request, context);
};
