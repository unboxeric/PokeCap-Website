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
const DRIFT = 5;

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
      // crimp-top cuts the top edge like the torn end of a booster pack.
      className="crimp-top mt-20 sm:mt-28"
    >
      {/*
        The words go in as the video's children, so they sit above the footage
        but below its pause button. ratio="auto" lets the box be as tall as
        the min-height or the words, whichever is more.
      */}
      <BackgroundVideo
        clip={clip}
        ratio="auto"
        parallax={56}
        controlPosition="bottom-right"
        sizes="100vw"
        className="min-h-[clamp(36rem,94svh,60rem)]"
        contentClassName="flex flex-col justify-end"
      >
        {/*
          The scrim travels with the words: solid 88% ink behind all of them
          (paper text on it stays above 7:1 over even the brightest frame),
          with a soft fade above so the water shows through at the top.
        */}
        <div aria-hidden="true" className="h-28 bg-linear-to-t from-ink/88 to-transparent sm:h-44" />
        <div className="bg-ink/88">
          <div className="shell pb-20 sm:pb-14">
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
      </BackgroundVideo>
    </section>
  );
}

function DriftLine({ x, text }: { x: MotionValue<string>; text: string }) {
  return (
    <>
      <motion.span style={{ x }} className="block will-change-transform">
        <PuffText text={text} className="text-[clamp(2.7rem,8.8vw,8.25rem)] leading-[1.02]" />
      </motion.span>{" "}
    </>
  );
}
