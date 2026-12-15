import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AccountLoading, AccountShell } from "@/components/account/account-parts";
import { SignOutButton } from "@/components/account/sign-out-button";
import { ensureProfile } from "@/lib/account/profile";
import { getUserSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Your account",
  // Personal pages: nothing here for a search engine.
  robots: { index: false, follow: false },
};

/**
 * The frame around every account page: the section navigation and the
 * sign-out button.
 *
 * Who is signed in is only known per request, so that check sits inside
 * <Suspense>: the site header and footer appear at once and the account area
 * follows.
 *
 * THIS LAYOUT IS NOT THE LOCK. A layout is not run again when someone moves
 * from one account page to another, so it cannot be trusted to guard them.
 * Every page in this folder calls requireUser() itself before it reads
 * anything; that is what sends a signed-out visitor to the sign-in page (and
 * brings them back to the exact page afterwards). Without Clerk keys (demo
 * mode) everyone is signed out, so every page here leads to the sign-in page,
 * which explains that accounts are not switched on yet.
 */
export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <div className="shell py-8 sm:py-12">
      <Suspense fallback={<AccountLoading label="Loading your account" />}>
        <AccountFrame>{children}</AccountFrame>
      </Suspense>
    </div>
  );
}

async function AccountFrame({ children }: { children: ReactNode }) {
  const session = await getUserSession();
  // Signed out: no account frame. The page itself redirects to sign-in.
  if (!session) return <>{children}</>;

  // The pages read the customer's profile row, so make sure it exists before they render.
  await ensureProfile(session);

  // A session means Clerk is switched on, so the sign-out button (a Clerk component) is safe to render.
  return <AccountShell signOut={<SignOutButton className="w-full" />}>{children}</AccountShell>;
}
