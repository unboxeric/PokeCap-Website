/**
 * Product analytics events, in one typed list so names stay consistent.
 *
 * `track()` is safe to call from any Client Component. It silently does
 * nothing when PostHog has no project token (demo mode) or when the visitor
 * has not accepted analytics, and it can never throw.
 *
 * Never pass personal data (names, email addresses, message text) as a
 * property: only facts such as which topic was picked or how many cards.
 */
import { safeEventProps } from "./clean-event";
import { captureEvent } from "./posthog-client";

export type AnalyticsEvent = "contact_submitted" | "sell_request_submitted";

export type AnalyticsProps = Record<string, string | number | boolean | null | undefined>;

export function track(event: AnalyticsEvent, props?: AnalyticsProps): void {
  try {
    captureEvent(event, safeEventProps(props));
  } catch {
    // Analytics must never break the page it is measuring.
  }
}
