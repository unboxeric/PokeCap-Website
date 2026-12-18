import { CardArt } from "@/components/cards/card-art";
import type { CardArtData } from "@/lib/cards/types";
import { cn } from "@/lib/utils";

/**
 * One card in the art: a single card, drawn or (with `photo`, a path under
 * public/cards) a real card photo, or a drawn supply such as sleeves.
 *
 * Never sealed product or a graded slab. Those have real photos
 * (src/data/product-examples.ts), and CLAUDE.md keeps drawings for things
 * no photo exists of, so TypeScript refuses "sealed" and "graded" here.
 */
type GuideArtCard = CardArtData & { category: "singles" | "accessories" };

/**
 * Two cards, leaning on each other, for the space beside a guide's title:
 * <GuidePage art={<GuideArt cards={[...]} />} />. The second card sits in front.
 *
 * Decoration only, so they are hidden from screen readers. A real card photo
 * is an example of a card we like to see, never stock and never priced; pick
 * one the page does not already show, so no photo appears twice. They only
 * appear on wide screens, where there is room beside the title; on a phone
 * the guide starts straight away with its words.
 */
export function GuideArt({ cards, className }: { cards: readonly [GuideArtCard, GuideArtCard]; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative mr-6 hidden h-60 w-64 shrink-0 lg:block", className)}>
      <CardArt product={cards[0]} className="absolute top-6 left-2 w-36 -rotate-9 shadow-float" />
      <CardArt product={cards[1]} className="absolute top-0 right-2 w-36 rotate-6 shadow-float" />
    </div>
  );
}
