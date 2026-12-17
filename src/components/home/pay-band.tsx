"use client";

/*
 * PayBand: the one big moment in the middle of the home page.
 *
 * There used to be a boxed video of waves here. The owner did not like it, so
 * it is gone. Instead the band is part of the page itself: soft lagoon colour
 * (from the chapter around it in src/app/page.tsx) with two rows of real card
 * photos (every card photo on the site, each once) sliding past each other on
 * a tilted table (HomeCardRiver), fading into the page at the top and bottom,
 * and one Liquid Glass panel over them carrying the words and the main
 * button. No frame, no hard edges, no video download.
 *
 * What moves, all of it tied to the scroll and written straight to
 * `transform` (React does not re-render while you scroll):
 * - the two rows of cards slide in opposite directions;
 * - the glass panel rises into place as it comes up the screen;
 * - a streak of light crosses the glass;
 * - the two big lines drift a little sideways, in opposite directions.
 * Under reduced motion all of it stays still.
 *
 * The words come from src/config/site.ts (selling.payoutMethods and
 * selling.minimumCollection), so they only ever say what the owner confirmed.
 */
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { PuffText } from "@/components/brand/puff-text";
import { HomeCardRiver } from "@/components/motion/home-card-river";
import { ScrollTilt, useScrollStrength } from "@/components/motion/home-scroll";
import { HomeSheen } from "@/components/motion/home-sheen";
import { ButtonLink } from "@/components/ui/button";
import { Glass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import { allCardExamples } from "@/data/card-examples";
import { showcaseCards } from "@/data/showcase-cards";
import { payLines } from "./pay-lines";
import styles from "./pay-band.module.css";

/** How far (in % of the window width) the big lines start and finish from their resting place. */
const DRIFT = 2;

/**
 * The cards sliding behind the glass: every card photo on the site, each once,
 * so the river has as many different cards as it can (the owner asked for
 * variety and no repeats). First the example cards (src/data/card-examples.ts),
 * then the showcase singles that have a photo (src/data/showcase-cards.ts).
 */
const riverPhotos = [
  ...new Set([
    ...allCardExamples.map((card) => card.src),
    ...showcaseCards.flatMap((card) => (card.category === "singles" && card.photo ? [card.photo] : [])),
  ]),
];

const lines = payLines(siteConfig.selling.payoutMethods);
const lead = lines ? "We pay by" : "Tell us about";
const big = lines ?? ["your cards."];

const noMinimum = !siteConfig.selling.minimumCollection?.trim();
const body = [
  lines ? "We agree which one with you when you accept an offer." : null,
  noMinimum
    ? "There is no minimum: one special card is as welcome as a whole binder."
    : "Tell us what you have and we will reply by email.",
  "Nothing is agreed until you say yes.",
]
  .filter(Boolean)
  .join(" ");

export function PayBand() {
  const ref = useRef<HTMLElement>(null);
  // 0 when the band's top meets the bottom of the window, 1 when its bottom leaves the top.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const strength = useScrollStrength();

  // The first line slides right as you scroll down, the second slides left.
  const toRight = useTransform(() => `${(scrollYProgress.get() - 0.5) * 2 * DRIFT * strength.get()}vw`);
  const toLeft = useTransform(() => `${(scrollYProgress.get() - 0.5) * -2 * DRIFT * strength.get()}vw`);

  return (
    <section ref={ref} aria-labelledby="pay-heading" className="relative overflow-x-clip py-24 sm:py-32">
      {/* Scenery behind the glass: real card photos, fading into the page above and below. */}
      <HomeCardRiver photos={riverPhotos} className="absolute inset-x-0 inset-y-0" />

      <div className="shell relative">
        {/* Rise only, no 3D tilt: tilting a live-blur glass panel over moving cards was the costliest paint on the page. */}
        <ScrollTilt from={{ y: 90 }} settle={0.72}>
          <Glass className={`${styles.panel} max-w-5xl overflow-clip p-6 sm:p-10 lg:p-14`}>
            <HomeSheen />
            <h2 id="pay-heading">
              <span className="block font-display text-[clamp(1.35rem,1.4vw+1rem,2.1rem)] leading-tight font-semibold">
                {lead}
              </span>{" "}
              {big.map((line, index) => (
                <DriftLine key={line} x={index % 2 === 0 ? toRight : toLeft} text={line} />
              ))}
            </h2>

            <div className="mt-7 flex flex-col items-start gap-x-10 gap-y-6 md:flex-row md:items-end md:justify-between">
              <p className="max-w-[46ch] text-[clamp(1.05rem,0.4vw+1rem,1.25rem)] leading-relaxed">{body}</p>
              <ButtonLink href="/sell" tone="caramel" size="lg" className="shrink-0">
                Sell us your cards
              </ButtonLink>
            </div>
          </Glass>
        </ScrollTilt>
      </div>
    </section>
  );
}

function DriftLine({ x, text }: { x: MotionValue<string>; text: string }) {
  return (
    <>
      <motion.span style={{ x }} className="block will-change-transform">
        <PuffText text={text} className="text-[clamp(2.3rem,7.4vw,5.6rem)] leading-[1.04]" />
      </motion.span>{" "}
    </>
  );
}
