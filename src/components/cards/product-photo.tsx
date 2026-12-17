import Image from "next/image";
import { safeSourceUrl } from "@/components/motion/media-source";
import { isCommonsCredit, type CommonsCredit, type ProductExample } from "@/data/product-examples";
import { cn } from "@/lib/utils";

/**
 * Real photos of sealed product and graded cards, listed (with their credit)
 * in src/data/product-examples.ts.
 *
 * They are examples of what PokeCap buys: never stock, never priced. Every
 * Wikimedia Commons photo is shown with a visible credit line, because the
 * licences (CC BY and CC BY-SA) ask for one. Photos the owner supplied have
 * no credit to show, so they get none.
 */

/** "Photo: Jane Doe, CC BY-SA 4.0", plus "(cropped)" when we cut it out of a larger photo. */
export function productCreditText(credit: CommonsCredit): string {
  return `Photo: ${credit.author}, ${credit.licence}${credit.cropped ? " (cropped)" : ""}`;
}

/**
 * The credits for a group of photos, one line per source photo (several
 * examples can be cropped from the same photo). Each line links to the file's
 * page on Commons, which also has the full licence. Photos the owner
 * supplied are skipped; when nothing is left, nothing is rendered.
 */
export function ProductCredits({ examples, className }: { examples: readonly ProductExample[]; className?: string }) {
  const seen = new Set<string>();
  const credits = examples
    .map((example) => example.credit)
    .filter(isCommonsCredit)
    .filter((credit) => !seen.has(credit.sourceUrl) && seen.add(credit.sourceUrl));
  if (credits.length === 0) return null;
  return (
    <ul role="list" className={cn("text-[0.9rem] leading-snug text-ink-soft", className)}>
      {credits.map((credit) => {
        const href = safeSourceUrl(credit.sourceUrl);
        const text = productCreditText(credit);
        return (
          <li key={credit.sourceUrl}>
            {href ? (
              <a
                className="link inline-flex min-h-11 items-center [overflow-wrap:anywhere]"
                href={href}
                rel="noopener noreferrer"
                target="_blank"
              >
                {text}
                <span className="visually-hidden"> (opens the photo&apos;s page in a new tab)</span>
              </a>
            ) : (
              text
            )}
          </li>
        );
      })}
    </ul>
  );
}

/*
 * One `sizes` value for each kind of photo, used everywhere that kind is
 * drawn. The home page shows the same photo small in a "What we buy" pocket
 * (ProductFan) and larger on the shelf just below it (ExampleShelf). With one
 * value the browser asks for the same file both times and downloads it once,
 * instead of once per place (the pocket simply gets a sharper copy).
 */

/** Sealed product: a quarter of the row on tablets and up, about half the screen on a phone. */
export const SEALED_PHOTO_SIZES = "(min-width: 1024px) 14rem, (min-width: 640px) 25vw, 45vw";

/** Graded cards in their cases: five to a row on desktop, three on tablets, two on a phone. */
export const GRADED_PHOTO_SIZES = "(min-width: 1024px) 12rem, (min-width: 576px) 30vw, 45vw";

/** The pointer-only lean shared by the photos. Still under reduced motion. */
const lean =
  "transition-transform duration-500 ease-settle group-hover:[transform:perspective(720px)_rotateX(5deg)_rotateY(-9deg)_scale(1.03)] motion-reduce:transition-none motion-reduce:group-hover:transform-none";

interface ProductPhotoProps {
  example: ProductExample;
  /** The `sizes` hint for the browser. Defaults to SEALED_PHOTO_SIZES; graded photos use GRADED_PHOTO_SIZES. */
  sizes?: string;
  /** Crop the photo to this shape (a Tailwind aspect class). Leave it out to show the whole photo. */
  aspect?: string;
  /** Show the title under the photo. */
  showTitle?: boolean;
  /** Show the credit line under the photo. Turn it off when the group's credits are shown together. */
  showCredit?: boolean;
  className?: string;
}

/**
 * One photo in a sticker frame, with its title and (for a Commons photo) its credit. It leans back a
 * little when the pointer is over it (put `group` on it or a parent), and
 * stays still under reduced motion.
 */
export function ProductPhoto({
  example,
  sizes = SEALED_PHOTO_SIZES,
  aspect,
  showTitle = true,
  showCredit = true,
  className,
}: ProductPhotoProps) {
  const credited = showCredit && isCommonsCredit(example.credit);
  return (
    <figure className={cn("group", className)}>
      <div
        className={cn(
          "overflow-hidden rounded-2xl border-[length:var(--outline-width)] border-pine bg-paper shadow-[var(--shadow-sticker-sm)]",
          lean,
        )}
      >
        <Image
          src={example.src}
          alt={example.alt}
          width={example.width}
          height={example.height}
          sizes={sizes}
          loading="lazy"
          className={cn("h-auto w-full", aspect && cn(aspect, "object-cover"))}
        />
      </div>
      {showTitle || credited ? (
        <figcaption className="mt-2.5">
          {showTitle ? (
            <span className="block font-display text-[1.02rem] leading-tight">{example.title}</span>
          ) : null}
          {credited ? <ProductCredits examples={[example]} /> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}

/**
 * Up to three photos fanned out like cards in a hand, for the small pockets
 * in the "What we buy" section. They spread a little further when the pointer
 * is over the tile (the tile carries the `group` class), and do not move
 * under reduced motion. Decorative: the words beside it say what it is, and
 * the caller shows the credits as text.
 */
export function ProductFan({
  examples,
  aspect = "aspect-[4/5]",
  sizes = SEALED_PHOTO_SIZES,
  className,
}: {
  examples: readonly ProductExample[];
  /** The shape every photo is cropped to. */
  aspect?: string;
  /**
   * The `sizes` hint: the shelf's value for this kind of photo (SEALED_PHOTO_SIZES,
   * the default, or GRADED_PHOTO_SIZES), so each photo is downloaded only once.
   */
  sizes?: string;
  className?: string;
}) {
  const shown = examples.slice(0, 3);
  // The first photo is on top, in the middle; the other two peek out either side.
  const place = [
    "z-30 group-hover:-translate-y-[5%] group-hover:scale-[1.04]",
    "z-20 -rotate-[10deg] -translate-x-[18%] translate-y-[2%] group-hover:-rotate-[15deg] group-hover:-translate-x-[27%]",
    "z-10 rotate-[10deg] translate-x-[18%] translate-y-[2%] group-hover:rotate-[15deg] group-hover:translate-x-[27%]",
  ];
  return (
    <div aria-hidden="true" className={cn("grid place-items-center", className)}>
      {shown.map((example, index) => (
        <div
          key={example.id}
          className={cn(
            "col-start-1 row-start-1 w-[74%] overflow-hidden rounded-xl border-2 border-pine bg-paper shadow-[var(--shadow-sticker-sm)] transition-[translate,rotate,scale] duration-500 ease-settle motion-reduce:transition-none",
            shown.length === 1 && "w-[86%]",
            place[index],
          )}
        >
          <Image
            src={example.src}
            alt=""
            width={example.width}
            height={example.height}
            sizes={sizes}
            loading="lazy"
            className={cn("h-auto w-full object-cover", aspect)}
          />
        </div>
      ))}
    </div>
  );
}
