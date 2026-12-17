import { GradedSlab } from "@/components/cards/graded-slab";
import { ProductCredits, ProductPhoto } from "@/components/cards/product-photo";
import { Glass } from "@/components/ui/glass";
import { allCardExamples, type CardExample } from "@/data/card-examples";
import { gradedExamples, gradedPhotos, sealedPhotos } from "@/data/product-examples";
import { cn } from "@/lib/utils";

/*
 * The three helpers below draw a graded case around a real card photo, for
 * when there is no photo of a graded card. The pockets in
 * src/components/home/what-we-buy.tsx use them too.
 */

/** A real card photo by id. An unknown id throws, so a typo fails early. */
export function cardById(id: string): CardExample {
  const card = allCardExamples.find((example) => example.id === id);
  if (!card) throw new Error(`Unknown card example: ${id}`);
  return card;
}

/** The label colour of each drawn example slab, in the order of `gradedExamples`. */
export const slabTints = ["var(--color-berry)", "var(--color-teal)", "var(--color-caramel-deep)"];

/**
 * Leans a drawing back on hover, as if picked up to look at. Only the pointer
 * triggers it (the drawings are not links), and it stays still under reduced motion.
 */
export const tilt =
  "transition-transform duration-500 ease-settle group-hover:[transform:perspective(640px)_rotateX(8deg)_rotateY(-14deg)_scale(1.05)] motion-reduce:transition-none motion-reduce:group-hover:transform-none";

/**
 * "Examples of what we buy", in photos: real photos of sealed product, then
 * of graded cards, one row each. Shown under that heading on the home page
 * (src/components/home/what-we-buy.tsx) and on /sell.
 *
 * The sealed photos are crops of one CC BY-SA photo, so their credit line
 * stays right under them (the licence asks for it). The graded photos are
 * the owner's own and carry no credit line. They are examples, never stock
 * and never priced, and the images load lazily, as the shelf sits low on
 * both pages.
 *
 * One glass panel for the whole shelf (CLAUDE.md: one glass layer per
 * section). Its headings are level 3: put it inside a section with a level 2
 * heading, once per page (the headings carry fixed ids).
 */
export function ExampleShelf({ className }: { className?: string }) {
  return (
    <Glass className={cn("grid grid-cols-1 gap-y-10 p-5 sm:p-8", className)}>
      <div>
        <h3 id="sealed-examples" className="display-sm">
          Sealed product, for example
        </h3>
        <p className="mt-1.5 max-w-[60ch]">
          Boxes, packs, tins and blisters that have never been opened. Older or newer, English, Japanese or another
          language.
        </p>
        <ul
          role="list"
          aria-labelledby="sealed-examples"
          className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4"
        >
          {sealedPhotos.map((example) => (
            <li key={example.id}>
              <ProductPhoto example={example} aspect="aspect-[5/4]" showCredit={false} />
            </li>
          ))}
        </ul>
        <ProductCredits examples={sealedPhotos} className="mt-3" />
      </div>

      <div className="border-t-2 border-dashed border-pine/30 pt-8">
        <h3 id="graded-examples" className="display-sm">
          Examples of graded cards
        </h3>
        <p className="mt-1.5 max-w-[60ch]">
          Cards a grading company has already checked, graded and sealed in a clear case with a label.
        </p>
        {gradedPhotos.length > 0 ? (
          <ul
            role="list"
            aria-labelledby="graded-examples"
            className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 min-[36rem]:grid-cols-3 lg:grid-cols-5"
          >
            {gradedPhotos.map((example) => (
              <li key={example.id}>
                <ProductPhoto
                  example={example}
                  aspect="aspect-[3/5]"
                  sizes="(min-width: 1024px) 12rem, (min-width: 576px) 30vw, 45vw"
                />
              </li>
            ))}
          </ul>
        ) : (
          <GradedFallbackList />
        )}
      </div>

      <p className="text-[0.95rem]">Examples of what we buy. Nothing here is for sale, and none of it has a price.</p>
    </Glass>
  );
}

/** Real card photos in drawn cases, shown only if the list of graded photos is ever empty. */
function GradedFallbackList() {
  return (
    <>
      <p className="mt-1.5 max-w-[60ch]">These are real cards in drawn cases, and the grades are examples.</p>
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
    </>
  );
}
