/**
 * The last check on an analytics event before it is sent.
 *
 * PostHog is already set up so that it cannot read a form field (see
 * posthog-client.ts). This is the second lock on the same door, and it also
 * keeps the owner's own admin area out of the visitor numbers.
 *
 * Pure functions with a type-only import, so they can be unit tested.
 */
import type { CaptureResult } from "posthog-js";

/** Pages only the owner uses. Nothing that happens on them is counted. */
const PRIVATE_PREFIXES = ["/admin", "/sign-in"] as const;

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** Properties that could carry something a visitor typed, selected or copied. */
const TYPED_TEXT_PROPERTIES = ["$input_value", "$selected_content", "$copied_text"] as const;

/**
 * Returns the event to send, or null to drop it.
 * `pathname` is the page the visitor is on (window.location.pathname).
 */
export function cleanAnalyticsEvent(event: CaptureResult | null, pathname: string): CaptureResult | null {
  if (!event || isPrivatePath(pathname)) return null;

  const properties = { ...event.properties };
  for (const key of TYPED_TEXT_PROPERTIES) delete properties[key];

  // A click is recorded with the chain of elements around it. Drop any value="" attribute from that chain.
  const elements: unknown = properties.$elements;
  if (Array.isArray(elements)) {
    properties.$elements = elements.map((element: unknown) => {
      if (element === null || typeof element !== "object") return element;
      const copy: Record<string, unknown> = { ...element };
      delete copy.attr__value;
      return copy;
    });
  }

  return { ...event, properties };
}

const MAX_LABEL_LENGTH = 80;
const LOOKS_LIKE_EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;

/**
 * Tidies the properties passed to `track()`. They are meant to be short facts
 * (which topic was picked, whether a link was given). As a safety net against
 * a future mistake, anything long enough to be a sentence or that looks like
 * an email address is left out, along with empty values.
 */
export function safeEventProps(
  props: Record<string, string | number | boolean | null | undefined> | undefined,
): Record<string, string | number | boolean> {
  const safe: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === null || value === undefined) continue;
    if (typeof value === "string" && (value.length > MAX_LABEL_LENGTH || LOOKS_LIKE_EMAIL.test(value))) continue;
    safe[key] = value;
  }
  return safe;
}
