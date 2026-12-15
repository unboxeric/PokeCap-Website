/**
 * Product analytics events, in one typed list so names stay consistent.
 * Placeholder no-op: the analytics feature wires this to PostHog (only after
 * the visitor has accepted analytics, and only when a PostHog key exists).
 * Safe to call from any Client Component.
 */
export type AnalyticsEvent =
  | "product_viewed"
  | "product_added_to_cart"
  | "cart_opened"
  | "checkout_started"
  | "checkout_completed"
  | "wishlist_added"
  | "wishlist_removed"
  | "search_performed"
  | "filter_applied"
  | "contact_submitted"
  | "sell_request_submitted"
  | "newsletter_subscribed";

export type AnalyticsProps = Record<string, string | number | boolean | null | undefined>;

export function track(event: AnalyticsEvent, props?: AnalyticsProps): void {
  void event;
  void props;
}
