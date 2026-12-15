"use client";

import { useAuth, useClerk } from "@clerk/nextjs";
import { ShieldCheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

/**
 * Opens Clerk's own profile window, where a customer changes their email
 * address, password and other sign-in details. Those live with Clerk, not in
 * our database, so we hand over to Clerk's screen rather than rebuild it.
 *
 * ONLY render this where Clerk is configured and someone is signed in (the
 * account area): the hooks below throw without Clerk's provider.
 */
export function ManageSignInButton() {
  const clerk = useClerk();
  // Clerk's window can only open once Clerk has finished loading in the browser.
  const { isLoaded } = useAuth();

  return (
    <Button
      tone="aqua"
      aria-haspopup="dialog"
      aria-disabled={!isLoaded}
      onClick={() => {
        if (isLoaded) clerk.openUserProfile();
      }}
    >
      <ShieldCheckIcon size={22} weight="fill" aria-hidden="true" />
      Manage email and password
    </Button>
  );
}
