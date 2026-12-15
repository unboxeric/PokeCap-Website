import type { ReactNode } from "react";
import { CardArt } from "@/components/cards/card-art";
import { showcaseCards } from "@/data/showcase-cards";
import type { CardArtData, CardKind } from "@/lib/cards/types";
import { cn } from "@/lib/utils";
import { buying, type BuyingId } from "./buying";

/** The nth decorative card of a kind, with a plain stand-in if the list is ever cut short. */
function showcase(category: CardKind, index = 0): CardArtData {
  return (
    showcaseCards.filter((card) => card.category === category)[index] ?? {
      name: "Your card",
      category,
      element: "water",
    }
  );
}

/** A loose pile of three cards, for "whole collections". */
function Pile() {
  const cards = [showcase("singles", 2), showcase("singles", 4), showcase("singles", 5)];
  const tilts = ["-rotate-12 -translate-x-[22%]", "rotate-[10deg] translate-x-[22%]", "-rotate-2"];
  return (
    <div className="relative aspect-[63/88]">
      {cards.map((card, index) => (
        <div key={card.name} className={cn("absolute inset-0", tilts[index])}>
          <CardArt product={card} className={edge} />
        </div>
      ))}
    </div>
  );
}

/** A thin outline, so a pale card still has an edge inside its pale pocket. */
const edge = "shadow-[0_0_0_1.5px_var(--color-pine)]";

const drawings: Record<BuyingId, { art: ReactNode; tilt: string }> = {
  singles: { art: <CardArt product={showcase("singles", 1)} className={edge} />, tilt: "-rotate-3" },
  // No outline here: the sealed pack has a zig-zag top that a box-shadow cannot follow.
  sealed: { art: <CardArt product={showcase("sealed", 0)} />, tilt: "rotate-2" },
  graded: { art: <CardArt product={showcase("graded", 0)} />, tilt: "-rotate-2" },
  collections: { art: <Pile />, tilt: "rotate-1" },
};

/**
 * What PokeCap buys, laid out like a page from a card binder: four pockets,
 * one kind of thing in each. The drawings are decoration (not stock, not
 * links); the words underneath carry the meaning.
 */
export function WhatWeBuy() {
  return (
    <section aria-labelledby="buy-heading" className="shell pt-20 sm:pt-28">
      <h2 id="buy-heading" className="display-lg">
        What we buy
      </h2>
      <p className="lede mt-4">Not sure whether yours counts? Send the form anyway and we will tell you.</p>

      <div className="sticker relative mt-9 bg-foam p-5 sm:p-8 lg:pl-[5.5rem]">
        {/* The punched edge of a binder page. */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 hidden w-14 flex-col items-center justify-evenly border-r-2 border-dashed border-pine/35 lg:flex"
        >
          {[0, 1, 2].map((hole) => (
            <span
              key={hole}
              className="size-5 rounded-full border-[length:var(--outline-width)] border-pine bg-sky shadow-[inset_2px_2px_0_rgb(18_59_59/0.18)]"
            />
          ))}
        </div>

        <ul role="list" className="grid grid-cols-1 gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          {buying.map(({ id, title, body }) => (
            // Phone: pocket beside the title, words underneath. Wider: pocket beside both. From tablet up: pocket on top.
            <li
              key={id}
              className="grid grid-cols-[4.75rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 min-[26rem]:grid-cols-[8rem_minmax(0,1fr)] min-[26rem]:gap-y-1.5 sm:block"
            >
              {/* The pocket: a clear sleeve with a card tucked in. */}
              <div
                aria-hidden="true"
                className="sleeve overflow-hidden rounded-2xl border-2 border-pine/40 bg-white/60 px-[14%] pt-[12%] pb-[9%] min-[26rem]:row-span-2 sm:px-[20%]"
              >
                <div className={drawings[id].tilt}>{drawings[id].art}</div>
              </div>
              <h3 className="display-sm min-[26rem]:self-end sm:mt-4">{title}</h3>
              <p className="col-span-2 text-ink-soft min-[26rem]:col-span-1 min-[26rem]:col-start-2 min-[26rem]:self-start sm:mt-1.5">
                {body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
