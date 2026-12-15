import "server-only";
import * as Sentry from "@sentry/nextjs";

type Context = Record<string, string | number | boolean | null | undefined>;

/**
 * Records a checkout or payment problem for the owner: one line in the server
 * log, and an error in Sentry when Sentry is connected (it does nothing
 * otherwise).
 *
 * Only pass identifiers (order ID, Stripe event ID, error code) as context.
 * Never pass request bodies, addresses, emails or keys.
 */
export function reportCheckoutProblem(where: string, error: unknown, context: Context = {}): void {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "Unknown error";
  console.error(`[checkout] ${where}: ${message}`, context);
  Sentry.captureException(error instanceof Error ? error : new Error(`${where}: ${message}`), {
    tags: { area: "checkout", where },
    extra: context,
  });
}
