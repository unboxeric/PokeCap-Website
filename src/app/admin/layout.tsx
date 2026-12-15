import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { AdminLoading, AdminShell } from "@/components/admin/admin-shell";
import { SignInBridge } from "@/components/admin/sign-in-bridge";
import { SignOut } from "@/components/admin/sign-out";
import { ClerkBoundary } from "@/components/auth/clerk-boundary";
import { getAdminSession, getSession, isAdminPreview } from "@/lib/auth/session";
import { features } from "@/lib/env";
import { serverFeatures } from "@/lib/env.server";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | PokeCap admin" },
  // Nothing in here is for a search engine.
  robots: { index: false, follow: false },
};

/**
 * The owner's admin area. Only the owner, and staff they invite in Clerk,
 * can open it.
 *
 * Who gets in is decided here AND again by every page (adminPage() in
 * src/lib/admin/guard.ts) and every action (src/lib/admin/actions.ts): a
 * layout is not re-run on each navigation, so it is never the only check.
 *
 * Clerk's provider is mounted here through ClerkBoundary, which is the only
 * place it may be mounted.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  // With no way to sign in (and no local preview), the admin area does not exist: a plain 404.
  if (!serverFeatures.clerk && !isAdminPreview()) notFound();

  return (
    <ClerkBoundary>
      {/* Who is asking is only known per request, so everything inside streams in. */}
      <Suspense
        fallback={
          <div className="shell py-8">
            <AdminLoading label="Checking who is signed in" />
          </div>
        }
      >
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </ClerkBoundary>
  );
}

async function AdminGate({ children }: { children: ReactNode }) {
  await connection();

  const admin = await getAdminSession();
  if (!admin) {
    // Signed in but not an admin: exactly as if the page did not exist.
    if ((await getSession()).isAuthenticated) notFound();
    // Signed out: off to sign in, and back to this same address afterwards. The page itself is never rendered.
    return <SignInBridge />;
  }

  return (
    <AdminShell preview={isAdminPreview()} signOut={features.clerk ? <SignOut /> : null}>
      {children}
    </AdminShell>
  );
}
