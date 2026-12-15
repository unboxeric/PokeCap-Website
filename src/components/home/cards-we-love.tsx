import { CardShowcase } from "@/components/motion/card-showcase";
import { ButtonLink } from "@/components/ui/button";
import { allCardExamples } from "@/data/card-examples";

/**
 * "Cards we love to see": the real card photos from src/data/card-examples.ts
 * (the owner's five, then the extra variety) in a row, each with its name,
 * set and a small label for its language or kind. A click, a tap or Enter opens a card
 * large with its number and year.
 *
 * These are examples of the kind of card PokeCap buys. They are not for
 * sale and carry no prices; the sentence under the heading says so, and so
 * does the large view.
 */
export function CardsWeLove() {
  return (
    <section aria-labelledby="love-heading" className="shell overflow-x-clip pt-20 sm:pt-28">
      <h2 id="love-heading" className="display-lg">
        Cards we love to see
      </h2>
      <p className="lede mt-4">
        Vintage ex cards, Gold Stars, old promos, Japanese and Chinese prints and modern alternate arts, like these.
        They are examples of what we buy, not cards for sale.
      </p>

      <CardShowcase cards={allCardExamples} layout="row" className="-mx-4 mt-6" />

      <p className="mt-6">
        <ButtonLink href="/sell" tone="caramel">
          Sell us your cards
        </ButtonLink>
      </p>
    </section>
  );
}
