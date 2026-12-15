import type { ReactNode } from "react";

/**
 * Authentication provider slot. Placeholder passthrough: the auth feature
 * replaces this with a ClerkProvider that only mounts when Clerk keys exist.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
