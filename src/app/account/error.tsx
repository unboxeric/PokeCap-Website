"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

/**
 * Shown when an account page could not load its data (the database was
 * unreachable, say). The details stay in the server log; the customer gets a
 * plain message and a way to try again.
 */
export default function AccountError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // The digest matches this failure to its entry in the server log. No personal data.
    console.error("[account] page failed to load", error.digest ?? "");
  }, [error]);

  return (
    <div role="alert" className="sticker p-7 sm:p-10">
      <h1 className="display-md">We could not load this page</h1>
      <p className="lede mt-4">
        Something went wrong on our side while fetching your account. Nothing has been changed or lost.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Button tone="lagoon" onClick={reset}>
          Try again
        </Button>
      </div>
      <p className="mt-6 text-[0.95rem] text-ink-soft">
        If it keeps happening, email us at{" "}
        <a className="link [overflow-wrap:anywhere]" href={`mailto:${siteConfig.contact.email}`}>
          {siteConfig.contact.email}
        </a>
        .
      </p>
    </div>
  );
}
