"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { UserCircleIcon } from "@phosphor-icons/react";
import { capClass } from "@/components/ui/button";
import { ACCOUNT_HOME, SIGN_IN_PATH } from "@/lib/account/nav";

/**
 * The header's account link when Clerk is switched on.
 *
 * ONLY render this where Clerk is configured (AccountButton checks
 * features.clerk first): the hook below throws without Clerk's provider.
 *
 * Until Clerk has loaded in the browser nobody counts as signed in, so the
 * link starts as "Sign in" and changes to "Your account" a moment later for
 * signed-in customers. The icon is outlined when signed out and filled when
 * signed in, and the link's name says which it is.
 */
export function AccountLink() {
  const { isLoaded, isSignedIn } = useAuth();
  const signedIn = Boolean(isLoaded && isSignedIn);

  return (
    <Link
      href={signedIn ? ACCOUNT_HOME : SIGN_IN_PATH}
      aria-label={signedIn ? "Your account" : "Sign in"}
      className={capClass({ tone: "paper", size: "sm", iconOnly: true })}
    >
      <UserCircleIcon size={24} weight={signedIn ? "fill" : "regular"} aria-hidden="true" />
    </Link>
  );
}
