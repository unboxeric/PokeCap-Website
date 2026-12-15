import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { AnalyticsProvider } from "./analytics-provider";
import { AuthProvider } from "./auth-provider";
import { SmoothScroll } from "./smooth-scroll";

/** Everything that wraps the whole app, in one place. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <AnalyticsProvider>
        <MotionConfig reducedMotion="user">
          <SmoothScroll>{children}</SmoothScroll>
        </MotionConfig>
        <Toaster
          position="bottom-center"
          toastOptions={{
            unstyled: true,
            classNames: {
              toast:
                "sticker flex w-full items-start gap-3 px-4 py-3 font-sans text-[0.98rem] text-ink shadow-[var(--shadow-sticker)]",
              title: "font-bold",
              description: "text-ink-soft",
              actionButton: "cap cap-sm cap-lagoon ml-auto shrink-0",
              closeButton: "cap cap-sm cap-paper",
            },
          }}
        />
      </AnalyticsProvider>
    </AuthProvider>
  );
}
