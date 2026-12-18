import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { AnalyticsProvider } from "./analytics-provider";
import { SmoothScroll } from "./smooth-scroll";

/** Everything that wraps the whole app, in one place. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AnalyticsProvider>
      <MotionConfig reducedMotion="user">
        <SmoothScroll>{children}</SmoothScroll>
      </MotionConfig>
    </AnalyticsProvider>
  );
}
