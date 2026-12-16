import type { ReactNode } from "react";
import { CardShowcase } from "@/components/motion/card-showcase";
import { allCardExamples, type CardExample } from "@/data/card-examples";
import { cn } from "@/lib/utils";

/**
 * A sideways row of real card photos for a guide, with one honest caption.
 *
 *   <GuideCardRow ids={["dragonite-promo-wizards", "gengar-ex-firered-leafgreen"]} label="Older cards" caption="..." />
 *
 * The cards come from src/data/card-examples.ts and open large on a click or
 * tap. They are examples, never stock and never priced, so the caption must
 * say so. An unknown id throws, so a typo fails early.
 */
interface GuideCardRowProps {
  /** Ids from src/data/card-examples.ts, in the order to show them. */
  ids: readonly string[];
  /** Names the list for screen readers. */
  label: string;
  /** The line under the row. It should say these are examples and not for sale. */
  caption: ReactNode;
  className?: string;
}

export function GuideCardRow({ ids, label, caption, className }: GuideCardRowProps) {
  const cards = ids.map((id): CardExample => {
    const card = allCardExamples.find((example) => example.id === id);
    if (!card) throw new Error(`Unknown card example: ${id}`);
    return card;
  });
  return (
    <figure className={cn("mt-2 flex flex-col gap-1", className)}>
      <CardShowcase cards={cards} layout="row" label={label} />
      <figcaption className="px-4 text-[0.95rem] text-ink-soft">{caption}</figcaption>
    </figure>
  );
}
