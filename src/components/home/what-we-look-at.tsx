import { CardArt } from "@/components/cards/card-art";
import { CardFlip } from "@/components/motion/card-flip";
import { ScrollSpin, ScrollTilt } from "@/components/motion/home-scroll";
import { ButtonLink } from "@/components/ui/button";
import { checkSteps, type CheckArea } from "@/content/condition-guide";
import { BottleCap } from "./bottle-cap";

/**
 * A few words for each place wear shows up, short enough for the back of a
 * card. The names and the full explanations come from the condition guide
 * (src/content/condition-guide.ts); keep these in step with it.
 */
const hints: Record<CheckArea, string> = {
  corners: "White specks, or tips gone soft and round.",
  edges: "White nicks along the border.",
  surface: "Scratches, scuffs, dents and stains.",
  creases: "A fold line, or a curve with no line.",
};

function CardBack() {
  return (
    <div className="flex h-full flex-col px-[8%] py-[7%]">
      <p className="font-display text-[1.15rem] leading-tight font-bold">Where wear shows</p>
      <ol role="list" className="mt-3 flex flex-1 flex-col justify-around">
        {checkSteps.map((step, index) => (
          <li key={step.area} className="flex items-start gap-2.5">
            <span
              aria-hidden="true"
              className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 border-pine bg-butter font-display text-[0.8rem] leading-none font-bold"
            >
              {index + 1}
            </span>
            <span className="min-w-0 leading-snug">
              <span className="block font-bold">{step.label}</span>
              <span className="block text-[0.9rem] text-ink-soft">{hints[step.area]}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * "What we look at": a card the visitor can turn over to see the four places
 * wear shows up, with a link to the full condition guide. The same four are
 * named in the paragraph, so nothing depends on turning the card.
 *
 * As the section scrolls past, the bottle cap behind the card turns and the
 * card swings in from a slight angle (transform only; still under reduced
 * motion).
 */
export function WhatWeLookAt() {
  return (
    <section aria-labelledby="look-heading" className="shell overflow-x-clip pt-20 sm:pt-28">
      <div className="grid items-center gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <div>
          <h2 id="look-heading" className="display-lg">
            What we look at
          </h2>
          <p className="lede mt-4">
            Condition matters when we look over your cards. Wear shows up in four places: the corners, the edges, the
            surface, and any creases or bends.
          </p>
          <p className="prose-measure mt-4">
            Our condition guide shows how to check your own cards the same way, and which of the five grades fits, from
            Near Mint to Damaged. It helps when you are describing what you have.
          </p>
          <p className="mt-7">
            <ButtonLink href="/condition-guide" tone="lagoon">
              Read the condition guide
            </ButtonLink>
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[26rem] py-6">
          {/* A bottle cap behind the card. Decoration only. */}
          <ScrollSpin turn={120} className="absolute top-[42%] left-1/2 w-[92%] -translate-x-1/2 -translate-y-1/2">
            <BottleCap tone="bluebell" fine className="w-full" />
          </ScrollSpin>
          <ScrollTilt from={{ y: 70, rotate: 8, rotateY: -24 }} className="relative">
            <CardFlip
              label="A card you can turn over"
              frontDescription="Showing the front of the card."
              backDescription="Showing the back of the card: the four places wear shows."
              className="w-[min(17rem,74vw)]"
              // Scroll margin as tall as the card (88/63 of its width) plus the gap, so that tabbing
              // to the button brings the card into view too, clear of the sticky header. It is capped
              // at the screen height less the header and the button (10rem), and less the consent
              // banner while that is open, so on a short screen (a phone on its side, 200% zoom) the
              // button itself always stays in view.
              buttonClassName="scroll-mt-[min(calc(min(17rem,74vw)*88/63+3rem),calc(100svh-10rem-var(--consent-banner-height,0px)))]"
              faceClassName="border-[length:var(--outline-width)] border-pine"
              front={
                <CardArt
                  product={{ name: "Your card", category: "singles", element: "grass" }}
                  className="h-full w-full"
                />
              }
              back={<CardBack />}
            />
          </ScrollTilt>
        </div>
      </div>
    </section>
  );
}
