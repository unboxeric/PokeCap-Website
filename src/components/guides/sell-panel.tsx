import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { glassClass } from "@/components/ui/glass";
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
  /** Replaces the default sentence under the heading: a string, or paragraphs (<p>, <Prose>) of your own. */
  body?: ReactNode;
  /** The panel's id, for an "On this page" link. Defaults to "sell-panel". */
  id?: string;
  className?: string;
}

const DEFAULT_BODY =
  "Tell us what you have through the form: single cards, sealed product, graded cards or a whole collection. You do not need to list every card. We take a look and reply by email, and nothing is agreed until you say yes.";

export function SellPanel({ heading = "Thinking of selling?", body, id = "sell-panel", className }: SellPanelProps) {
  const headingId = `${id}-heading`;
  return (
    // A warm Liquid Glass panel over a wash of butter and caramel (the stage is the wrapper).
    <div className={cn("glass-stage glass-stage-warm prose-measure", className)}>
      <section
        id={id}
        aria-labelledby={headingId}
        className={cn("sticker-cocoa scroll-mt-28 p-6 sm:p-7", glassClass("panel"))}
      >
        <h2 id={headingId} className="display-md">
          {heading}
        </h2>
        <div className="mt-3 flex flex-col gap-3">
          {body === undefined ? <p>{DEFAULT_BODY}</p> : typeof body === "string" ? <p>{body}</p> : body}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          <ButtonLink href="/sell" tone="caramel">
            Sell us your cards
          </ButtonLink>
          <ButtonLink href="/schedule" tone="paper">
            Find us at a show
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
