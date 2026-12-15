import type { ReactNode } from "react";
import { ConsentBanner, ConsentBannerSpacer } from "@/components/consent/consent-banner";
import { features } from "@/lib/env";

/**
 * Wraps the whole app (see app-providers.tsx).
 *
 * With no PostHog project token (demo mode) this is a plain passthrough: no
 * banner, no analytics code. With a token it adds the "can we count your
 * visit?" banner. PostHog itself is started from src/instrumentation-client.ts
 * and stays switched off until the visitor accepts, so there is no React
 * context to provide here: components call `track()` from
 * src/lib/analytics/track.ts directly.
 */
export function AnalyticsProvider({ children }: { children: ReactNode }) {
  if (!features.posthog) return <>{children}</>;

  return (
    <>
      <ConsentBanner />
      {children}
      <ConsentBannerSpacer />
    </>
  );
}
