import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkAppearance } from "@/lib/auth/clerk-appearance";
import { ADMIN_HOME, SIGN_IN_PATH } from "@/lib/auth/paths";
import { features } from "@/lib/env";

/**
 * Clerk's provider, mounted ONLY around the sign-in page and the admin area.
 *
 * Visitors never sign in, so the public pages do not load Clerk at all: that
 * keeps them fast and means no sign-in cookies or scripts for people who are
 * only reading the site or filling in a form.
 *
 * Without Clerk keys this is a plain passthrough (demo mode). Clerk's provider
 * throws when its keys are missing, so it is only ever mounted behind this check.
 */
export function ClerkBoundary({ children }: { children: ReactNode }) {
  if (!features.clerk) return <>{children}</>;

  return (
    <ClerkProvider
      appearance={clerkAppearance}
      signInUrl={SIGN_IN_PATH}
      // Used only when the sign-in page was opened without a "come back here" address.
      signInFallbackRedirectUrl={ADMIN_HOME}
      afterSignOutUrl="/"
    >
      {children}
    </ClerkProvider>
  );
}
