"use client";

import { useEffect, useRef } from "react";
import { CheckCircleIcon, InfoIcon } from "@phosphor-icons/react";
import type { Notice } from "@/lib/admin/notices";
import { cn } from "@/lib/utils";

/**
 * The confirmation shown at the top of a list after an action sent the owner
 * back to it ("Deleted.", "Saved. It is live on the schedule page.").
 *
 * It takes keyboard focus when it appears, so screen reader users hear it,
 * and it removes "?notice=..." from the address, so reloading or sharing the
 * page does not show an old confirmation again.
 */
export function FlashNotice({ notice }: { notice: Notice }) {
  const element = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    element.current?.focus();
    const url = new URL(window.location.href);
    if (url.searchParams.has("notice")) {
      url.searchParams.delete("notice");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  const success = notice.tone === "success";
  const NoticeIcon = success ? CheckCircleIcon : InfoIcon;
  return (
    <p
      ref={element}
      tabIndex={-1}
      role="status"
      className={cn(
        "mb-4 flex scroll-mt-28 gap-2.5 rounded-2xl border-2 px-3.5 py-2.5 font-semibold",
        success ? "border-leaf bg-leaf-soft" : "border-caramel-deep bg-butter",
      )}
    >
      <NoticeIcon
        aria-hidden="true"
        weight="fill"
        className={cn("mt-0.5 size-5 shrink-0", success ? "text-leaf" : "text-caramel-deep")}
      />
      {notice.message}
    </p>
  );
}
