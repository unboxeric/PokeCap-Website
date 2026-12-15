import { BottleCap } from "@/components/home/bottle-cap";
import { cn } from "@/lib/utils";

/**
 * Decoration that sits BEHIND a schedule card, so the Liquid Glass has
 * something to show: a bottle cap and a bubble that peek out round the card's
 * edge, and a soft patch of colour, all blurred where the card covers them.
 *
 * The easy way to get it is <EventCard backdrop={0} />. To place it yourself,
 * put it before the card, inside a `relative` wrapper that is exactly the
 * size of the card:
 *
 *   <div className="relative">
 *     <EventBackdrop index={0} />
 *     <EventCard ... />
 *   </div>
 *
 * It takes no room of its own (so nothing shifts), is hidden from screen
 * readers and ignores the pointer. On a phone the pieces stick out at most
 * 10px to the sides, which fits inside the page margin even at 320px wide;
 * they reach a little further on wider screens, where the margin is bigger.
 * Above and below they reach up to 2.5rem, so leave about 2rem between cards.
 *
 * `index` picks one of three arrangements, so cards in a row do not look copied.
 */
export function EventBackdrop({ index = 0 }: { index?: number }) {
  const { Washes, Stickers } = ARRANGEMENTS[Math.abs(Math.trunc(index)) % ARRANGEMENTS.length];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {/* The soft patches are cut off at the card's edge, so only the glass shows them. */}
      <div className="absolute inset-0 overflow-hidden rounded-sticker">
        <Washes />
      </div>
      <Stickers />
    </div>
  );
}

/** A flat sticker bubble with the usual pine outline. */
function Bubble({ className }: { className: string }) {
  return <span className={cn("absolute rounded-full border-[length:var(--outline-width)] border-pine", className)} />;
}

/** A soft patch of colour that stays behind the card. */
function Wash({ className }: { className: string }) {
  return <span className={cn("absolute rounded-full", className)} />;
}

const ARRANGEMENTS = [
  {
    Washes: () => <Wash className="top-[10%] left-[28%] size-36 bg-aqua" />,
    Stickers: () => (
      <>
        <BottleCap tone="lagoon" className="absolute -top-6 right-[8%] w-24 rotate-12 sm:-top-9 sm:w-32" />
        <Bubble className="-bottom-4 -left-2.5 size-16 bg-butter sm:-left-5 sm:size-20" />
      </>
    ),
  },
  {
    Washes: () => <Wash className="top-[6%] left-[42%] size-36 bg-butter" />,
    Stickers: () => (
      <>
        <BottleCap
          tone="caramel"
          cocoa
          className="absolute right-[14%] -bottom-7 w-24 -rotate-6 sm:-bottom-10 sm:w-32"
        />
        <Bubble className="-top-4 left-[52%] size-12 bg-bluebell sm:-top-6 sm:size-16" />
      </>
    ),
  },
  {
    Washes: () => <Wash className="bottom-[4%] left-[8%] size-32 bg-bluebell" />,
    Stickers: () => (
      <>
        <BottleCap
          tone="bluebell"
          className="absolute top-[26%] -right-2.5 w-20 -rotate-12 sm:-right-4 sm:w-28 lg:-right-7"
        />
        <Bubble className="-top-4 left-[24%] size-12 bg-aqua sm:-top-6 sm:size-16" />
      </>
    ),
  },
] as const;
