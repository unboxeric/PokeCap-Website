import Link from "next/link";
import { CardArt } from "@/components/cards/card-art";
import { ScrollTilt } from "@/components/motion/home-scroll";
import { ButtonLink } from "@/components/ui/button";
import { showcaseCards } from "@/data/showcase-cards";
import { cn } from "@/lib/utils";
import styles from "./closing-band.module.css";

/**
 * Three photo cards peeking out of the pack: the first three showcase singles
 * (src/data/showcase-cards.ts). The "What we buy" pile shows the last three,
 * so between them every showcase card is seen up close. Decoration only.
 */
const peeking = showcaseCards.filter((card) => card.category === "singles").slice(0, 3);
const tilts = ["-rotate-[14deg] translate-y-[10%]", "-rotate-3", "rotate-[10deg] translate-y-[8%]"];
/** On hover, or while a link in the pack has keyboard focus, the cards fan out a little further. */
const fanned = [
  "motion-safe:group-hover:-rotate-[22deg] motion-safe:group-hover:-translate-x-[14%] motion-safe:group-focus-within:-rotate-[22deg] motion-safe:group-focus-within:-translate-x-[14%]",
  "motion-safe:group-hover:-translate-y-[12%] motion-safe:group-focus-within:-translate-y-[12%]",
  "motion-safe:group-hover:rotate-[18deg] motion-safe:group-hover:translate-x-[14%] motion-safe:group-focus-within:rotate-[18deg] motion-safe:group-focus-within:translate-x-[14%]",
];

/** How each card starts, deep inside the pack, before it rises out as the band scrolls up. */
const rising = [
  { y: 150, rotate: 16 },
  { y: 190, rotate: 0 },
  { y: 150, rotate: -16 },
] as const;

/**
 * The last thing on the home page: the main action once more, shaped like a
 * sealed booster pack, with the two places to go for anything else. It makes
 * no promises about prices or timing.
 *
 * As it scrolls up, the pack straightens and the three cards rise out of it
 * one after another (ScrollTilt; the pack's own edge hides them until they
 * clear it). Transform only, and still under reduced motion.
 */
export function ClosingBand() {
  return (
    <section aria-labelledby="closing-heading" className="group shell pt-20 sm:pt-28">
      <ScrollTilt from={{ y: 60, rotate: -3, rotateX: 10 }}>
        <div className={styles.pack}>
          <div className={styles.wrapper}>
            <div aria-hidden="true" className={styles.seal} />
            <div className="grid flex-1 items-center gap-x-10 gap-y-8 px-6 py-8 sm:px-9 md:py-11 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:px-12">
              <div>
                <h2 id="closing-heading" className="display-lg">
                  Got cards to sell?
                </h2>
                <p className="mt-4 max-w-[50ch] text-[1.1rem] leading-relaxed text-ink">
                  Clearing out a binder, or parting with one special card? Tell us what you have and we will reply by
                  email.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <ButtonLink href="/sell" tone="paper" size="lg">
                    Sell us your cards
                  </ButtonLink>
                  <Link href="/contact" className="link inline-flex min-h-11 items-center decoration-cocoa">
                    Contact us
                  </Link>
                  <Link href="/faq" className="link inline-flex min-h-11 items-center decoration-cocoa">
                    Questions
                  </Link>
                </div>
              </div>

              <div aria-hidden="true" className="hidden justify-center lg:flex">
                {peeking.map((card, index) => (
                  <ScrollTilt
                    key={card.name}
                    from={rising[index % rising.length]}
                    settle={0.5 - index * 0.04}
                    className="-mx-3 w-28 xl:w-32"
                  >
                    <div
                      className={cn(
                        "transition-[rotate,translate] duration-500 ease-[var(--ease-pop)]",
                        tilts[index],
                        fanned[index],
                      )}
                    >
                      <CardArt
                        product={card}
                        className="shadow-[0_0_0_2px_var(--color-cocoa),3px_4px_0_2px_rgb(122_79_61/0.45)]"
                      />
                    </div>
                  </ScrollTilt>
                ))}
              </div>
            </div>
            <div aria-hidden="true" className={styles.seal} />
          </div>
        </div>
      </ScrollTilt>
    </section>
  );
}
