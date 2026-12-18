import Image from "next/image";
import type { ReactNode } from "react";
import { cardAlt, cardExamples, type CardExample } from "@/data/card-examples";
import { cn } from "@/lib/utils";

/**
 * A photo of one real card from src/data/card-examples.ts, used in a guide to
 * show where something is printed.
 *
 *   <CardExamplePhoto cardId="charizard-ex-151" note="On this 2023 card ..." disclaimer="A real card, shown as an example." />
 *
 * The caption always names the card and carries the disclaimer, so an example
 * is never mistaken for stock: nothing here is for sale and nothing has a price.
 * The photo loads lazily and keeps its real proportions, so the page does not
 * jump when it arrives.
 */
interface CardExamplePhotoProps {
  /** An id from src/data/card-examples.ts. An unknown id throws, so a typo fails early. */
  cardId: string;
  /** What to notice on this card. */
  note: ReactNode;
  /** A short line saying this is an example and not for sale. */
  disclaimer: string;
  /** Put the caption beside the photo on wider screens, instead of under it. */
  beside?: boolean;
  className?: string;
}

function findCard(cardId: string): CardExample {
  const card = cardExamples.find((example) => example.id === cardId);
  if (!card) throw new Error(`Unknown card example: ${cardId}`);
  return card;
}

export function CardExamplePhoto({ cardId, note, disclaimer, beside = false, className }: CardExamplePhotoProps) {
  const card = findCard(cardId);
  return (
    <figure className={cn("flex flex-col gap-3", beside && "sm:flex-row sm:items-center sm:gap-6", className)}>
      <Image
        src={card.src}
        alt={cardAlt(card)}
        width={card.width}
        height={card.height}
        // Shown 11rem (176px) wide on every screen.
        sizes="176px"
        loading="lazy"
        className={cn("h-auto w-44 max-w-full rounded-[var(--radius-card)] shadow-float", beside && "shrink-0")}
      />
      <figcaption className="text-[0.95rem] text-ink-soft">
        <strong className="text-ink">
          {card.name}, {card.setName} {card.number} ({card.year}).
        </strong>{" "}
        {note} {disclaimer}
      </figcaption>
    </figure>
  );
}
