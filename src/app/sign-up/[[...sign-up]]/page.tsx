import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SignUp } from "@clerk/nextjs";
import { AccountsOffNotice } from "@/components/account/accounts-off-notice";
import { AuthLoading, AuthScreen } from "@/components/account/auth-screen";
import { SIGN_IN_PATH, SIGN_UP_PATH } from "@/lib/account/nav";
import { returnPathFrom } from "@/lib/account/return-path";
import { getSession } from "@/lib/auth/session";
import { serverFeatures } from "@/lib/env.server";

export const metadata: Metadata = {
  title: "Create an account",
  // Nothing here for a search engine.
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ redirect_url?: string | string[] }>;

/**
 * The create-account page. Clerk draws the form and handles every step
 * (which is why this route catches every address under /sign-up).
 *
 * Without Clerk keys (demo mode) it shows a notice instead: Clerk's
 * components cannot be rendered without them.
 */
export default function SignUpPage({ searchParams }: { searchParams: SearchParams }) {
  if (!serverFeatures.clerk) return <AccountsOffNotice />;

  return (
    <AuthScreen what="sign-up">
      {/* The address and the session are only known per request, so this part streams in. */}
      <Suspense fallback={<AuthLoading what="sign-up" />}>
        <SignUpForm searchParams={searchParams} />
      </Suspense>
    </AuthScreen>
  );
}

async function SignUpForm({ searchParams }: { searchParams: SearchParams }) {
  const returnTo = returnPathFrom((await searchParams).redirect_url);

  // Already signed in: go straight to where they were heading.
  if ((await getSession()).isAuthenticated) redirect(returnTo);

  return (
    <SignUp
      routing="path"
      path={SIGN_UP_PATH}
      signInUrl={SIGN_IN_PATH}
      // "force" makes Clerk use OUR checked destination and ignore the raw redirect_url in the address.
      forceRedirectUrl={returnTo}
      signInForceRedirectUrl={returnTo}
    />
  );
}
