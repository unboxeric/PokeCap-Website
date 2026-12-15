import { siteConfig } from "@/config/site";

/**
 * How long stock is held while a shopper pays.
 *
 * Stripe will not let a Checkout Session live for less than 30 minutes (or
 * more than 24 hours), so the hold can never be shorter than that either:
 * releasing stock while the payment page is still open would risk selling
 * the same card twice.
 */
const STRIPE_MIN_MINUTES = 30;
const STRIPE_MAX_MINUTES = 24 * 60;

/**
 * Stripe measures the 30 minutes from the moment IT creates the session,
 * which is a little after we ask. This margin covers the gap and small clock
 * differences, so a 30 minute hold is never rejected as "too short".
 */
const CLOCK_MARGIN_SECONDS = 120;

/** Minutes to hold stock in the database. */
export function holdMinutes(configured: number = siteConfig.commerce.reservationMinutes): number {
  const minutes = Number.isFinite(configured) ? Math.round(configured) : STRIPE_MIN_MINUTES;
  // Stay a few minutes under Stripe's 24 hour ceiling so the margin below still fits.
  return Math.min(STRIPE_MAX_MINUTES - 5, Math.max(STRIPE_MIN_MINUTES, minutes));
}

/** The matching `expires_at` for the Stripe Checkout Session, in seconds since 1970. */
export function stripeExpiresAt(nowMs: number, configured?: number): number {
  return Math.floor(nowMs / 1000) + holdMinutes(configured) * 60 + CLOCK_MARGIN_SECONDS;
}
