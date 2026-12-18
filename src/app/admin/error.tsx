"use client";

import { useEffect } from "react";
import { WarningCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { errorDigest } from "@/lib/observability/report";

/**
 * Shown when an admin page could not load, usually because the database
 * could not be reached. The details stay in the server log; nothing about
 * the failure is shown here.
 *
 * "Try again" calls `retry`, which asks the server for the page again.
 * (`reset` would only redraw what the browser already has: the same failure.)
 */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // The digest is an opaque reference that matches the entry in the server log. It carries no data.
    console.error("[admin] page failed to load", errorDigest(error) ?? "");
  }, [error]);

  return (
    <div role="alert" className="rounded-[1.125rem] border-2 border-berry bg-berry-soft p-5">
      <div className="flex gap-3">
        <WarningCircleIcon aria-hidden="true" weight="fill" className="mt-0.5 size-6 shrink-0 text-berry" />
        <div>
          <h1 className="display-sm">This page could not load</h1>
          <p className="mt-1">
            The database did not answer. Nothing was changed. Please try again in a moment; if it keeps happening, check
            the Setup page.
          </p>
          <div className="mt-4">
            <Button tone="paper" onClick={() => retry()}>
              Try again
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
