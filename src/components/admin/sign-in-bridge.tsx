"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { capClass } from "@/components/ui/button";
import { SIGN_IN_PATH } from "@/lib/auth/paths";

/**
 * Shown by the admin layout to a signed-out visitor, in place of the page
 * they asked for. It sends them to the sign-in page and remembers the
 * address they were heading to, so signing in brings them straight back.
 * (The sign-in page only honours addresses on this site.)
 *
 * The link is there for the moment before the redirect, and for anyone
 * browsing without JavaScript. Reads the address, so render it inside <Suspense>.
 */
export function SignInBridge() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const router = useRouter();
  // The whole address, filters included (?status=new), so signing in lands on the same view.
  const href = `${SIGN_IN_PATH}?redirect_url=${encodeURIComponent(search ? `${pathname}?${search}` : pathname)}`;

  useEffect(() => {
    router.replace(href);
  }, [router, href]);

  return (
    <div className="shell py-12 sm:py-16">
      <div className="sticker mx-auto max-w-xl p-7 text-center">
        <h1 className="display-sm">Sign in to carry on</h1>
        <p className="mt-2 text-ink-soft">This part of the site is for the people who run PokeCap.</p>
        <p className="mt-5">
          <Link href={href} className={capClass({ tone: "lagoon" })}>
            Go to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
