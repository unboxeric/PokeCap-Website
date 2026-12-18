import type { ReactNode } from "react";
import { CardArt } from "@/components/cards/card-art";
import { cardById, ExampleShelf, slabTints, tilt } from "@/components/cards/example-shelf";
import { GradedSlab } from "@/components/cards/graded-slab";
import { GRADED_PHOTO_SIZES, ProductCredits, ProductFan } from "@/components/cards/product-photo";
import { gradedExamples, gradedPhotos, sealedPhotos, type ProductExample } from "@/data/product-examples";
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

/**
 * A loose pile of three cards, for "whole collections": the last three showcase
 * singles. The closing band at the foot of the page shows the first three, so
 * between them every showcase card is seen up close.
 */
function Pile() {
  const cards = [showcase("singles", 3), showcase("singles", 4), showcase("singles", 5)];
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

/** The sealed photos for the small pocket: boxes either side of a display box. */
const sealedFan = ["booster-display-box", "booster-bundles", "build-and-battle-boxes"]
  .map((id) => sealedPhotos.find((example) => example.id === id))
  .filter((example): example is ProductExample => Boolean(example));

/** The graded photos for the small pocket: Shining Charizard in front, a Japanese promo either side. */
const gradedFan = [
  "shining-charizard-neo-destiny-psa-8",
  "squirtle-mcdonalds-japanese-psa-10",
  "ditto-phantom-gate-promo-japanese-psa-9",
]
  .map((id) => gradedPhotos.find((example) => example.id === id))
  .filter((example): example is ProductExample => Boolean(example));

const firstGraded = gradedExamples[0];

/** The drawn case, used only while there is no real photo of a graded card. */
const gradedFallback = firstGraded ? (
  <GradedSlab
    card={cardById(firstGraded.cardId)}
    grade={firstGraded.grade}
    gradeLabel={firstGraded.gradeLabel}
    tint={slabTints[0]}
  />
) : (
  <CardArt product={showcase("graded", 0)} />
);

/**
 * Each pocket's picture, how wide it sits in the pocket, its resting tilt,
 * and (for real photos) whose photos they are, so the credit can be shown.
 * The photo fans ask for the same file size as the shelf below them (the
 * sealed one by default, the graded one with GRADED_PHOTO_SIZES), so each
 * photo is downloaded once.
 */
const pockets: Record<BuyingId, { art: ReactNode; width: string; rest: string; photos?: readonly ProductExample[] }> = {
  singles: { art: <CardArt product={showcase("singles", 1)} className={edge} />, width: "w-[56%]", rest: "-rotate-3" },
  sealed:
    sealedFan.length > 0
      ? { art: <ProductFan examples={sealedFan} />, width: "w-[86%]", rest: "", photos: sealedFan }
      : { art: <CardArt product={showcase("sealed", 0)} />, width: "w-[56%]", rest: "-rotate-1" },
  graded:
    gradedFan.length > 0
      ? {
          art: <ProductFan examples={gradedFan} aspect="aspect-[3/5]" sizes={GRADED_PHOTO_SIZES} />,
          width: "w-[78%]",
          rest: "",
          photos: gradedFan,
        }
      : { art: gradedFallback, width: "w-[50%]", rest: "rotate-2" },
  collections: { art: <Pile />, width: "w-[52%]", rest: "rotate-1" },
};

/**
 * What PokeCap buys, laid out like a page from a card binder: four pockets,
 * one kind of thing in each. Below it, a shelf of examples (ExampleShelf, in
 * src/components/cards/example-shelf.tsx, which /sell shows too): real photos
 * of sealed product (with the photographer's credit) and of graded cards
 * (photos the owner supplied, which need no credit line).
 *
 * The pictures are examples (not stock, not links, never priced); the words
 * carry the meaning.
 */
export function WhatWeBuy() {
  return (
    <section aria-labelledby="buy-heading" className="shell pt-20 sm:pt-28">
      <h2 id="buy-heading" className="display-lg">
        Examples of what we buy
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
          {buying.map(({ id, title, body }) => {
            const pocket = pockets[id];
            return (
              // Phone: pocket beside the title, words underneath. Wider: pocket beside both. From tablet up: pocket on top.
              <li
                key={id}
                className="group grid grid-cols-[4.75rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 min-[26rem]:grid-cols-[8rem_minmax(0,1fr)] min-[26rem]:gap-y-1.5 sm:block"
              >
                {/* The pocket: a clear sleeve with the picture tucked in. */}
                <div
                  aria-hidden="true"
                  className="sleeve grid aspect-[5/6] place-items-center overflow-hidden rounded-2xl border-2 border-pine/40 bg-white/60 min-[26rem]:row-span-3"
                >
                  <div className={cn(pocket.width, pocket.photos ? null : tilt)}>
                    <div className={pocket.rest}>{pocket.art}</div>
                  </div>
                </div>
                <h3 className="display-sm min-[26rem]:self-end sm:mt-4">{title}</h3>
                <p className="col-span-2 text-ink-soft min-[26rem]:col-span-1 min-[26rem]:col-start-2 min-[26rem]:self-start sm:mt-1.5">
                  {body}
                </p>
                {pocket.photos ? (
                  <ProductCredits
                    examples={pocket.photos}
                    className="col-span-2 -mt-2 min-[26rem]:col-span-1 min-[26rem]:col-start-2 min-[26rem]:self-start sm:mt-0"
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>

      <ExampleShelf className="mt-8" />
    </section>
  );
}
