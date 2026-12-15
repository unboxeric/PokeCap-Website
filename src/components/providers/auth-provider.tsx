import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkAppearance } from "@/lib/account/clerk-appearance";
import { ACCOUNT_HOME, SIGN_IN_PATH, SIGN_UP_PATH } from "@/lib/account/nav";
import { features } from "@/lib/env";

/**
 * Sign-in for the whole site, provided by Clerk.
 *
 * Without Clerk keys this is a plain passthrough: everyone is signed out and
 * nothing from Clerk loads (demo mode). Clerk's provider throws when its keys
 * are missing, so it is only ever mounted behind this check.
 *
 * It must stay inside <body> (AppProviders already is): that is what lets the
 * rest of each page be prerendered while sign-in state arrives separately.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!features.clerk) return <>{children}</>;

  return (
    <ClerkProvider
      appearance={clerkAppearance}
      signInUrl={SIGN_IN_PATH}
      signUpUrl={SIGN_UP_PATH}
      // Used only when the sign-in page was opened without a "come back here" address.
      signInFallbackRedirectUrl={ACCOUNT_HOME}
      signUpFallbackRedirectUrl={ACCOUNT_HOME}
      afterSignOutUrl="/"
    >
      {children}
    </ClerkProvider>
  );
}
