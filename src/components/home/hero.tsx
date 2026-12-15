import { PuffText } from "@/components/brand/puff-text";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import type { Product } from "@/lib/catalog/types";
import { BottleCap } from "./bottle-cap";
import { CardFan } from "./card-fan";

/**
 * Top of the home page: what PokeCap is, the two things a visitor can do,
 * and a hand of featured cards. The headline and the sentence under it come
 * straight from src/config/site.ts (tagline and description).
 */
export function Hero({ featured }: { featured: Product[] }) {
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
          <div className="mt-8 flex flex-wrap gap-x-4 gap-y-4">
            <ButtonLink href="/shop" tone="lagoon" size="lg">
              Shop the cards
            </ButtonLink>
            <ButtonLink href="/sell" tone="paper" size="lg">
              Sell your cards
            </ButtonLink>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[34rem] lg:max-w-none">
          {/* A giant bottle cap behind the hand of cards. Decoration only. */}
          <BottleCap tone="butter" fine className="absolute top-1/2 left-1/2 w-[76%] -translate-x-1/2 -translate-y-1/2" />
          <CardFan products={featured} className="relative" />
        </div>
      </div>
    </section>
  );
}
