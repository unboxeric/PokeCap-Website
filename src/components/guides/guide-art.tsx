import { CardArt } from "@/components/cards/card-art";
import type { CardArtData } from "@/lib/cards/types";
import { cn } from "@/lib/utils";

/**
 * Two drawn cards, leaning on each other, for the space beside a guide's
 * title: <GuidePage art={<GuideArt cards={[...]} />} />.
 *
 * Decoration only. The cards are generated drawings (CardArt), not real cards
 * and not stock, so they are hidden from screen readers. They only appear on
 * wide screens, where there is room beside the title; on a phone the guide
 * starts straight away with its words.
 */
export function GuideArt({ cards, className }: { cards: readonly [CardArtData, CardArtData]; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative mr-6 hidden h-60 w-64 shrink-0 lg:block", className)}>
      <CardArt product={cards[0]} className="absolute top-6 left-2 w-36 -rotate-9 shadow-float" />
      <CardArt product={cards[1]} className="absolute top-0 right-2 w-36 rotate-6 shadow-float" />
    </div>
  );
}
