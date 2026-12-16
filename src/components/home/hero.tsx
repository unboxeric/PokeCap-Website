import Link from "next/link";
import { PuffText } from "@/components/brand/puff-text";
import { Magnetic } from "@/components/motion/magnetic";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import type { CardExample } from "@/data/card-examples";
import { BottleCap } from "./bottle-cap";
import { CardFan } from "./card-fan";
import { HeroBadge } from "./hero-badge";
import type { NextShowBadge } from "./next-show-badge";

interface HeroProps {
  /** Real card photos for the fanned hand (decoration; the first lands in the middle). */
  cards: readonly CardExample[];
  /** The next date on the schedule, or null when there is none. */
  nextShow: NextShowBadge | null;
}

/**
 * Top of the home page: what PokeCap is, the two things a visitor can do,
 * a quiet link for people who want to buy, and a hand of real card photos
 * with a glass badge over it. The headline and the
 * sentence under it come straight from src/config/site.ts (tagline and
 * description).
 */
export function Hero({ cards, nextShow }: HeroProps) {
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
          <p className="lede mt-6">{siteConfig.description}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-4">
            {/* The one main button on the page leans towards the mouse a little. */}
            <Magnetic>
              <ButtonLink href="/sell" tone="caramel" size="lg">
                Sell us your cards
              </ButtonLink>
            </Magnetic>
            <ButtonLink href="/schedule" tone="paper" size="lg">
              Show schedule
            </ButtonLink>
          </div>
          <p className="mt-4">
            <Link href="/buy" className="link inline-flex min-h-11 items-center">
              Buy from us in person
            </Link>
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[34rem] lg:max-w-none">
          {/* A giant bottle cap behind the hand of cards. Decoration only. */}
          <BottleCap
            tone="butter"
            fine
            className="absolute top-1/2 left-1/2 w-[76%] -translate-x-1/2 -translate-y-1/2"
          />
          <CardFan cards={cards} className="relative" />
          {/* The badge is placed by this wrapper, so its own transform is free for the pop-in. */}
          <div className="absolute inset-x-0 bottom-[9%] z-10 flex justify-center px-2">
            <HeroBadge show={nextShow} />
          </div>
        </div>
      </div>
    </section>
  );
}
