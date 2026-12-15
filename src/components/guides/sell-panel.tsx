import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The closing panel of a guide: a plain way on to the sell form.
 *
 * The default wording only says what the site really does (see /sell): you
 * describe your cards, PokeCap replies by email, and nothing is agreed until
 * you say yes. It promises no price, no payment method and no reply time.
 */
export interface SellPanelProps {
  /** Defaults to "Thinking of selling?". */
  heading?: string;
  /** Replaces the default sentence under the heading. */
  body?: ReactNode;
  /** Use when two panels share a page, so their headings keep different ids. */
  id?: string;
  className?: string;
}

export function SellPanel({ heading = "Thinking of selling?", body, id = "sell-panel", className }: SellPanelProps) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn("sticker sticker-cocoa prose-measure scroll-mt-28 bg-cream p-6 sm:p-7", className)}
    >
      <h2 id={headingId} className="display-md">
        {heading}
      </h2>
      <p className="mt-3">
        {body ??
          "Tell us what you have through the form: single cards, sealed product, graded cards or a whole collection. You do not need to list every card. We take a look and reply by email, and nothing is agreed until you say yes."}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <ButtonLink href="/sell" tone="caramel">
          Sell us your cards
        </ButtonLink>
        <ButtonLink href="/schedule" tone="paper">
          Find us at a show
        </ButtonLink>
      </div>
    </section>
  );
}
