import Link from "next/link";
import { PuffText } from "@/components/brand/puff-text";
import { HeroDepth } from "@/components/motion/home-hero-depth";
import { Magnetic } from "@/components/motion/magnetic";
import { ButtonLink } from "@/components/ui/button";
import { Glass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import type { CardExample } from "@/data/card-examples";
import type { VendingEvent } from "@/lib/schedule/types";
import { BottleCap } from "./bottle-cap";
import { CardFan } from "./card-fan";
import { HeroBadge } from "./hero-badge";
import pane from "./glass-pane.module.css";

interface HeroProps {
  /** Real card photos for the fanned hand (decoration; the first lands in the middle). */
  cards: readonly CardExample[];
  /** The upcoming events from getSchedule(), soonest first (empty when none are announced). */
  events: readonly VendingEvent[];
  /** The date (YYYY-MM-DD) that list was worked out for. */
  today: string;
}

/**
 * Top of the home page: what PokeCap is, the two things a visitor can do,
 * a quiet link for people who want to buy, and a hand of real card photos
 * with a glass badge over it. The headline and the sentence under it come
 * straight from src/config/site.ts (tagline and description).
 *
 * The hand is dealt in once when the page opens (the page's one orchestrated
 * moment). After that it follows the scroll: it tips back, sinks behind the
 * page and fans wider, and the big bottle cap behind it turns (HeroDepth).
 * The colour drifting behind the whole hero comes from the chapter around it
 * in src/app/page.tsx.
 */
export function Hero({ cards, events, today }: HeroProps) {
  return (
    <section className="shell overflow-x-clip pt-8 pb-4 sm:pt-12 lg:pt-16">
      <div className="grid items-center gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <PuffText
            as="h1"
            text={siteConfig.tagline}
            animate
            // The last class switches the letter-by-letter pop off for people who ask for reduced motion.
            className="text-[clamp(2.6rem,10.5vw,4.5rem)] leading-[0.98] lg:text-[clamp(3.1rem,4.9vw,4.1rem)] motion-reduce:[&_.puff-letter]:[animation:none]"
          />
          <p className="lede mt-6 text-ink">{siteConfig.description}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-4">
            {/* The one main button on the page leans towards the mouse a little. */}
            <Magnetic>
              <ButtonLink href="/sell" tone="caramel" size="lg">
                Sell us your cards
              </ButtonLink>
            </Magnetic>
            {/* The second choice is a pane of glass over the colour behind the hero. */}
            <Glass
              as={Link}
              href="/schedule"
              className={`${pane.pane} inline-flex min-h-14 items-center rounded-full px-7 font-display text-[1.15rem] font-semibold no-underline shadow-sticker-sm transition-[translate] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
            >
              Show schedule
            </Glass>
          </div>
          <p className="mt-4">
            <Link href="/buy" className="link inline-flex min-h-11 items-center">
              Buy from us in person
            </Link>
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[34rem] lg:max-w-none">
          <HeroDepth className="relative">
            {/* A giant bottle cap behind the hand of cards, turning as the hand fans out. Decoration only. */}
            <BottleCap
              tone="butter"
              fine
              className="absolute top-1/2 left-1/2 w-[76%] -translate-x-1/2 -translate-y-1/2 [rotate:calc(var(--spread,0)*75deg)]"
            />
            {/* Two small caps behind the hand and one in front, each drifting up at its own speed. */}
            <BottleCap
              tone="aqua"
              className="absolute top-[0%] left-[3%] w-12 [translate:0_calc(var(--spread,0)*-170px)] [rotate:calc(-14deg_+_var(--spread,0)*-120deg)] sm:w-14"
            />
            <BottleCap
              tone="bluebell"
              className="absolute top-[6%] right-[2%] w-9 [translate:0_calc(var(--spread,0)*-110px)] [rotate:calc(18deg_+_var(--spread,0)*140deg)] sm:w-11"
            />
            <CardFan cards={cards} className="relative" />
            <BottleCap
              tone="caramel"
              cocoa
              className="absolute right-[6%] bottom-[2%] z-10 w-10 [translate:0_calc(var(--spread,0)*-240px)] [rotate:calc(8deg_+_var(--spread,0)*200deg)] sm:w-12"
            />
          </HeroDepth>
          {/* The badge is placed by this wrapper, so its own transform is free for the pop-in. */}
          <div className="absolute inset-x-0 bottom-[9%] z-10 flex justify-center px-2">
            <HeroBadge events={events} today={today} />
          </div>
        </div>
      </div>
    </section>
  );
}
