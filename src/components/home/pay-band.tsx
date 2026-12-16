"use client";

/*
 * PayBand: the one big, full-width moment in the middle of the home page.
 * Slow ambient footage behind, a short honest line in the logo's puffy
 * lettering, and the main button.
 *
 * What keeps it light:
 * - BackgroundVideo loads only the still (lazily, like any image below the
 *   fold) until the band is on screen; only then does it fetch a video file,
 *   and it pauses as soon as the band leaves the screen or the tab is hidden.
 * - The two big lines drift a little sideways as the band scrolls past
 *   (motion's useScroll, written straight to `transform`; React does not
 *   re-render while you scroll).
 * - Reduced motion or data saver: the still image, and the lines stay put.
 *
 * The words come from src/config/site.ts (selling.payoutMethods and
 * selling.minimumCollection), so they only ever say what the owner confirmed.
 * The footage is scenery: nothing here claims it shows PokeCap.
 */
import { motion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef } from "react";
import { PuffText } from "@/components/brand/puff-text";
import { BackgroundVideo } from "@/components/motion/background-video";
import { REDUCED_MOTION_QUERY } from "@/components/motion/environment";
import { creditLine } from "@/components/motion/media-source";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { video } from "@/data/media";
import { payLines } from "./pay-lines";

const clip = video("waves-drift");

/** How far (in % of the window width) the big lines start and finish from their resting place. */
const DRIFT = 6;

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
  // 0 = no drift, 1 = drift. Starts at 0 so the page from the server and the first frame match.
  const strength = useSpring(0, { stiffness: 60, damping: 20 });

  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const apply = () => (query.matches ? strength.jump(0) : strength.set(1));
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [strength]);

  // The first line slides right as you scroll down, the second slides left.
  const toRight = useTransform(() => `${(scrollYProgress.get() - 0.5) * 2 * DRIFT * strength.get()}vw`);
  const toLeft = useTransform(() => `${(scrollYProgress.get() - 0.5) * -2 * DRIFT * strength.get()}vw`);

  return (
    <section
      ref={ref}
      aria-labelledby="pay-heading"
      // overflow-clip (not hidden) keeps position: sticky working elsewhere on the page.
      // crimp-top cuts the top edge like the torn end of a booster pack.
      className="crimp-top relative isolate mt-20 flex min-h-[clamp(36rem,94svh,60rem)] w-full items-end overflow-clip sm:mt-28"
    >
      <BackgroundVideo clip={clip} fill parallax={56} controlPosition="bottom-right" sizes="100vw" />

      {/*
        The scrim: 88% ink behind all the words (the bottom half of the band
        on a phone, a little less on wider screens), fading out towards the
        top so the water shows. Paper text on it stays above 7:1 even over
        the brightest frame.
      */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink/88 from-58% via-ink/50 via-80% to-ink/10 sm:from-50% sm:via-75%"
      />

      {/* Empty space lets clicks through to the pause button underneath; the words take clicks as normal. */}
      <div className="shell pointer-events-none relative w-full pt-28 pb-20 sm:pb-14">
        <div className="pointer-events-auto">
          <h2 id="pay-heading" className="text-paper">
            <span className="block font-display text-[clamp(1.35rem,1.4vw+1rem,2.1rem)] leading-tight font-semibold">
              {lead}
            </span>{" "}
            {big.map((line, index) => (
              <DriftLine key={line} x={index % 2 === 0 ? toRight : toLeft} text={line} />
            ))}
          </h2>

          <div className="mt-7 flex flex-col items-start gap-x-10 gap-y-6 md:flex-row md:items-end md:justify-between">
            <p className="max-w-[46ch] text-[clamp(1.05rem,0.4vw+1rem,1.25rem)] leading-relaxed text-paper">{body}</p>
            <ButtonLink href="/sell" tone="caramel" size="lg" className="shrink-0">
              Sell us your cards
            </ButtonLink>
          </div>

          <p className="mt-8 text-xs font-semibold text-paper/85">{creditLine(clip.credit, "Video")}</p>
        </div>
      </div>
    </section>
  );
}

function DriftLine({ x, text }: { x: MotionValue<string>; text: string }) {
  return (
    <>
      <motion.span style={{ x }} className="block will-change-transform">
        <PuffText
          text={text}
          className="text-[clamp(2.7rem,9.4vw,8.75rem)] leading-[1.02]"
        />
      </motion.span>{" "}
    </>
  );
}
