import type { ReactNode } from "react";
import { CardArt } from "@/components/cards/card-art";
import { GradedSlab } from "@/components/cards/graded-slab";
import { SealedProductArt } from "@/components/cards/sealed-product-art";
import { Glass } from "@/components/ui/glass";
import { allCardExamples, type CardExample } from "@/data/card-examples";
import { gradedExamples, sealedExamples } from "@/data/product-examples";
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

/** A real card photo by id. An unknown id throws, so a typo fails early. */
function cardById(id: string): CardExample {
  const card = allCardExamples.find((example) => example.id === id);
  if (!card) throw new Error(`Unknown card example: ${id}`);
  return card;
}

/** The label colour of each example slab, in the order of `gradedExamples`. */
const slabTints = ["var(--color-berry)", "var(--color-teal)", "var(--color-caramel-deep)"];

/**
 * Leans a drawing back on hover, as if picked up to look at. Only the pointer
 * triggers it (the tiles are not links), and it stays still under reduced motion.
 */
const tilt =
  "transition-transform duration-500 ease-settle group-hover:[transform:perspective(640px)_rotateX(8deg)_rotateY(-14deg)_scale(1.05)] motion-reduce:transition-none motion-reduce:group-hover:transform-none";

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

/** A sealed booster box with a loose sealed pack leaning on it. */
function SealedStack() {
  return (
    <div className="relative">
      <SealedProductArt kind="booster-box" palette="teal" />
      <SealedProductArt
        kind="booster-pack"
        palette="berry"
        className="absolute right-[-10%] bottom-[-4%] w-[50%] rotate-6"
      />
    </div>
  );
}

/** A thin outline, so a pale card still has an edge inside its pale pocket. */
const edge = "shadow-[0_0_0_1.5px_var(--color-pine)]";

const firstGraded = gradedExamples[0];

/** Each pocket's drawing, how wide it sits in the pocket, and its resting tilt. */
const drawings: Record<BuyingId, { art: ReactNode; width: string; rest: string }> = {
  singles: { art: <CardArt product={showcase("singles", 1)} className={edge} />, width: "w-[56%]", rest: "-rotate-3" },
  sealed: { art: <SealedStack />, width: "w-[84%]", rest: "-rotate-1" },
  graded: {
    art: firstGraded ? (
      <GradedSlab
        card={cardById(firstGraded.cardId)}
        grade={firstGraded.grade}
        gradeLabel={firstGraded.gradeLabel}
        tint={slabTints[0]}
      />
    ) : (
      <CardArt product={showcase("graded", 0)} />
    ),
    width: "w-[50%]",
    rest: "rotate-2",
  },
  collections: { art: <Pile />, width: "w-[52%]", rest: "rotate-1" },
};

/**
 * What PokeCap buys, laid out like a page from a card binder: four pockets,
 * one kind of thing in each. Below it, a shelf of examples: drawn sealed
 * product, and real cards in drawn graded cases.
 *
 * The drawings are decoration (not stock, not links, never priced); the
 * words carry the meaning.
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
          {buying.map(({ id, title, body }) => (
            // Phone: pocket beside the title, words underneath. Wider: pocket beside both. From tablet up: pocket on top.
            <li
              key={id}
              className="group grid grid-cols-[4.75rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 min-[26rem]:grid-cols-[8rem_minmax(0,1fr)] min-[26rem]:gap-y-1.5 sm:block"
            >
              {/* The pocket: a clear sleeve with the drawing tucked in. */}
              <div
                aria-hidden="true"
                className="sleeve grid aspect-[5/6] place-items-center overflow-hidden rounded-2xl border-2 border-pine/40 bg-white/60 min-[26rem]:row-span-2"
              >
                <div className={cn(drawings[id].width, tilt)}>
                  <div className={drawings[id].rest}>{drawings[id].art}</div>
                </div>
              </div>
              <h3 className="display-sm min-[26rem]:self-end sm:mt-4">{title}</h3>
              <p className="col-span-2 text-ink-soft min-[26rem]:col-span-1 min-[26rem]:col-start-2 min-[26rem]:self-start sm:mt-1.5">
                {body}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <ExampleShelf />
    </section>
  );
}

/**
 * Examples of sealed product and graded cards, side by side on wide screens.
 * One glass panel for the whole shelf (CLAUDE.md: one glass layer per section).
 */
function ExampleShelf() {
  return (
    <Glass className="mt-8 grid grid-cols-1 gap-x-8 gap-y-10 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div>
        <h3 id="sealed-examples" className="display-sm">
          Sealed product, for example
        </h3>
        <p className="mt-1.5 max-w-[60ch]">
          Boxes, packs, tins and blisters that have never been opened. Older or newer, English or Japanese.
        </p>
        <ul
          role="list"
          aria-labelledby="sealed-examples"
          className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4"
        >
          {sealedExamples.map((item) => (
            <li key={item.id} className="group">
              <div className={cn("mx-auto w-[88%]", tilt)}>
                <SealedProductArt kind={item.kind} palette={item.palette} />
              </div>
              <p className="mt-2 font-display text-[1.02rem] leading-tight">{item.title}</p>
              <p className="mt-0.5 text-[0.95rem]">
                {item.era}, {item.language}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="lg:border-l-2 lg:border-dashed lg:border-pine/30 lg:pl-8">
        <h3 id="graded-examples" className="display-sm">
          Graded cards, for example
        </h3>
        <p className="mt-1.5 max-w-[60ch]">
          Cards already graded and sealed in a case. These are real cards in drawn cases, and the grades are examples.
        </p>
        <ul role="list" aria-labelledby="graded-examples" className="mt-6 grid grid-cols-3 gap-x-3 gap-y-6 sm:gap-x-5">
          {gradedExamples.map((example, index) => {
            const card = cardById(example.cardId);
            return (
              <li key={example.id} className="group">
                <div className={tilt}>
                  <GradedSlab
                    card={card}
                    grade={example.grade}
                    gradeLabel={example.gradeLabel}
                    tint={slabTints[index % slabTints.length]}
                  />
                </div>
                <p className="mt-3 font-display text-[1.02rem] leading-tight">{card.name}</p>
                <p className="mt-0.5 text-[0.95rem]">
                  {card.setName}, example grade {example.grade}
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="text-[0.95rem] lg:col-span-2">
        Examples of what we buy. Nothing here is for sale, and none of it has a price.
      </p>
    </Glass>
  );
}
