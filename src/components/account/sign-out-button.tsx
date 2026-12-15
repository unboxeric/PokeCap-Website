"use client";

import { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { SignOutIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button, type ButtonSize, type ButtonTone } from "@/components/ui/button";

/**
 * Signs the customer out and takes them to the home page.
 *
 * ONLY render this where Clerk is configured and someone is signed in (the
 * account area): the hook below throws without Clerk's provider.
 */
export function SignOutButton({
  tone = "paper",
  size = "sm",
  className,
}: {
  tone?: ButtonTone;
  size?: ButtonSize;
  className?: string;
}) {
  const clerk = useClerk();
  const [leaving, setLeaving] = useState(false);

  async function signOut() {
    if (leaving) return; // one click is enough; the button stays focusable meanwhile
    setLeaving(true);
    try {
      await clerk.signOut({ redirectUrl: "/" });
    } catch {
      setLeaving(false);
      toast.error("We could not sign you out. Please check your connection and try again.");
    }
  }

  return (
    <>
      <Button tone={tone} size={size} className={className} onClick={signOut}>
        <SignOutIcon size={20} weight="bold" aria-hidden="true" />
        {leaving ? "Signing out" : "Sign out"}
      </Button>
      <span role="status" className="visually-hidden">
        {leaving ? "Signing you out" : ""}
      </span>
    </>
  );
}
