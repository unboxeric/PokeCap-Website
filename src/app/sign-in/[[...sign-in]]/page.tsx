import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { SignIn } from "@clerk/nextjs";
import { AuthLoading, AuthScreen } from "@/components/auth/auth-screen";
import { ClerkBoundary } from "@/components/auth/clerk-boundary";
import { SignInOffNotice } from "@/components/auth/sign-in-off-notice";
import { BackDoorArt, doorFrameClass } from "@/components/motion/action-sticker-art";
import { SIGN_IN_PATH, returnPathFrom } from "@/lib/auth/paths";
import { getSession } from "@/lib/auth/session";
import { serverFeatures } from "@/lib/env.server";

export const metadata: Metadata = {
  title: "Sign in",
  // Nothing here for a search engine.
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ redirect_url?: string | string[] }>;

/**
 * The sign-in page, for the people who run PokeCap. Clerk draws the form and
 * handles every step of signing in (which is why this route catches every
 * address under /sign-in). There is no sign-up page: new people are invited
 * from the Clerk dashboard.
 *
 * Without Clerk keys (demo mode) it shows a notice instead: Clerk's
 * components cannot be rendered without them.
 */
export default function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  if (!serverFeatures.clerk) {
    return (
      <BackRoom>
        <SignInOffNotice />
      </BackRoom>
    );
  }

  return (
    <BackRoom>
      <ClerkBoundary>
        <AuthScreen>
          {/* The address and the session are only known per request, so this part streams in. */}
          <Suspense fallback={<AuthLoading />}>
            <SignInForm searchParams={searchParams} />
          </Suspense>
        </AuthScreen>
      </ClerkBoundary>
    </BackRoom>
  );
}

/**
 * The visual frame: sign-in is the door to PokeCap's back room, so a door
 * (which opens a crack under the pointer) stands above whatever is inside.
 * Decoration only; the form or notice below carries the page's heading.
 */
function BackRoom({ children }: { children: ReactNode }) {
  return (
    <div className={`relative ${doorFrameClass}`}>
      <div className="shell flex justify-center pt-8 sm:pt-12">
        <BackDoorArt className="w-28 sm:w-32" />
      </div>
      <div className="-mt-6 sm:-mt-8">{children}</div>
    </div>
  );
}

async function SignInForm({ searchParams }: { searchParams: SearchParams }) {
  const returnTo = returnPathFrom((await searchParams).redirect_url);

  // Already signed in: go straight to where they were heading.
  if ((await getSession()).isAuthenticated) redirect(returnTo);

  return (
    <SignIn
      routing="path"
      path={SIGN_IN_PATH}
      // "force" makes Clerk use OUR checked destination and ignore the raw redirect_url in the address.
      forceRedirectUrl={returnTo}
    />
  );
}
