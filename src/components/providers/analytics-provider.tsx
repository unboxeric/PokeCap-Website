import type { ReactNode } from "react";

/**
 * Analytics provider slot. Placeholder passthrough: the observability feature
 * replaces this with PostHog page tracking that only runs when a key exists.
 */
export function AnalyticsProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
