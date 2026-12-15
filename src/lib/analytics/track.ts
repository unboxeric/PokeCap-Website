/**
 * Product analytics events, in one typed list so names stay consistent.
 * Placeholder no-op: the analytics feature wires this to PostHog (only after
 * the visitor has accepted analytics, and only when a PostHog key exists).
 * Safe to call from any Client Component. Never pass personal data (names,
 * email addresses, message text) as a property.
 */
export type AnalyticsEvent = "contact_submitted" | "sell_request_submitted";

export type AnalyticsProps = Record<string, string | number | boolean | null | undefined>;

export function track(event: AnalyticsEvent, props?: AnalyticsProps): void {
  void event;
  void props;
}
