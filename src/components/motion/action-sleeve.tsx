/**
 * ActionSleeve: one real card photo sliding down into a clear sleeve, with a
 * bottle cap and sparkles behind it. Used beside the /sell heading.
 *
 * Props:
 * - `card`: one entry from src/data/card-examples.ts. Shown as an example of
 *   a card we like to see, never as stock or with a price.
 * - `className`: size and placement (the art is about 15rem wide by default).
 *
 * A Server Component. The slide plays once on load (CSS) and not at all under
 * reduced motion. The photo is decorative here (alt=""): the page text says
 * what matters, and the card's name is given as a small caption.
 */
import Image from "next/image";
import { BottleCap } from "@/components/home/bottle-cap";
import { cardAlt, type CardExample } from "@/data/card-examples";
import { cn } from "@/lib/utils";
import styles from "./action-art.module.css";

export function ActionSleeve({ card, className }: { card: CardExample; className?: string }) {
  return (
    <figure className={cn("relative mx-auto w-60 shrink-0 select-none", className)}>
      <BottleCap tone="butter" className="absolute -top-4 -left-8 w-24 rotate-12" />
      <BottleCap tone="aqua" className="absolute -right-6 bottom-16 w-16 -rotate-6" />

      <div className="relative mx-auto w-44 pt-6" aria-hidden="true">
        {/* The card sits behind the front of the sleeve. */}
        <div className={cn("relative", styles.slideIn)}>
          <Image
            src={card.src}
            width={card.width}
            height={card.height}
            alt=""
            sizes="176px"
            className="h-auto w-full rounded-[0.6rem] border-[length:var(--outline-width)] border-pine"
          />
        </div>
        {/* The sleeve: a clear pocket with an open top, a gloss streak and the pine outline. */}
        <div className="absolute inset-x-[-7px] top-[30%] bottom-[-7px] rounded-b-[0.9rem] border-[length:var(--outline-width)] border-t-0 border-pine bg-foam/35 shadow-[var(--shadow-sticker)]">
          <span className="absolute top-3 left-3 h-[70%] w-2 rounded-full bg-paper/70" />
          <span className="absolute inset-x-0 -top-px h-1.5 rounded-full bg-pine/60" />
        </div>
      </div>

      <figcaption className="mt-4 text-center text-[0.9rem] text-ink-soft">
        <span className="visually-hidden">Example card: </span>
        {cardAlt(card)}
      </figcaption>
    </figure>
  );
}
