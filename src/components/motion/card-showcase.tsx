"use client";

/*
 * CardShowcase: the real card photos (src/data/card-examples.ts) on show.
 * Every card sits on a HoloCard, so the foil and a slight tilt follow the
 * pointer, and opens large in the Lightbox with its name, set, number and year.
 *
 * These are EXAMPLES of cards PokeCap likes to buy. Nothing here is for sale
 * and nothing carries a price; the Lightbox says so under each card.
 *
 * Props:
 *   cards?     which cards, in order. Default: all of `cardExamples`.
 *   layout?    "fan"  (default) an overlapping hand of cards. Fits any width
 *                     without scrolling, so it is the one for a hero.
 *              "row"  one row that scrolls sideways, snapping card by card on
 *                     phones. Good inside a section, with captions.
 *              "grid" two across on phones, three on tablets, five on desktop.
 *   label?     names the list for screen readers. Default "Examples of cards
 *              we like to buy".
 *   captions?  show each card's name, set and number under it, with a small
 *              label for its language or kind (cardBadge). Default: on for
 *              "row" and "grid". Never shown in "fan" (no room).
 *   note?      the line under the details in the Lightbox. Default says the
 *              card is an example and not for sale. Pass null for no line.
 *   priority?  load the photos straight away. Only when the showcase is at
 *              the very top of a page. Default false (lazy).
 *   className? for the outer wrapper.
 *
 * How each kind of input works:
 *   Mouse     hover lifts the card and the foil follows the pointer; a click
 *             opens it large.
 *   Keyboard  Tab reaches every card (a real <button>); focus lifts it; Enter
 *             or Space opens it large.
 *   Touch     the first tap lifts the card and starts the foil shimmering (a
 *             small magnifier badge appears); a second tap opens it large; a
 *             tap anywhere else puts it back. Screen readers are told what
 *             the second tap does.
 *
 * Sharpness: no card is ever laid out wider than half the pixel width of the
 * smallest scan in the set (less the lift), so a 600-pixel scan is never
 * stretched on a 2x screen.
 */
import Image from "next/image";
import { MagnifyingGlassPlusIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { HoloCard } from "@/components/cards/holo-card";
import { Chip } from "@/components/ui/chip";
import { cardAlt, cardBadge, cardExamples, type CardExample } from "@/data/card-examples";
import { cn } from "@/lib/utils";
import { Lightbox, type LightboxItem } from "./lightbox";

export type CardShowcaseLayout = "fan" | "row" | "grid";

export interface CardShowcaseProps {
  cards?: readonly CardExample[];
  layout?: CardShowcaseLayout;
  label?: string;
  captions?: boolean;
  note?: string | null;
  priority?: boolean;
  className?: string;
}

const DEFAULT_NOTE = "An example of a card we like to buy. It is not for sale here.";

/**
 * How much a lifted card grows, per layout, for the sharpness cap. (A fan in a
 * container narrower than 640px lifts by 1.5 instead, but its cards are under
 * 10rem wide there, so they stay well inside the cap.)
 */
const LIFT_SCALE: Record<CardShowcaseLayout, number> = { fan: 1.25, row: 1.05, grid: 1.05 };

/** How far each card in a fan overlaps the one before it (as a share of its width), and how much it turns. */
const FAN_STEP = 0.5;
const FAN_TURN_DEGREES = 6;

const listClass: Record<CardShowcaseLayout, string> = {
  // Padding (in container units) leaves room for the lifted card above and the dropped outer cards below.
  fan: "flex justify-center pt-[min(12cqw,6rem)] pb-[min(6cqw,3rem)]",
  // Padding keeps the lift, the tilt and the focus ring clear of the scroller's clipped edges.
  row: "flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain px-4 pt-6 pb-6 sm:snap-none",
  grid: "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5",
};

const itemClass: Record<CardShowcaseLayout, string> = {
  // The turn and drop arrive as CSS variables (set per card below) so that a lifted card can straighten up.
  fan: "w-(--fan-w) shrink-0 origin-bottom translate-y-(--fan-drop) rotate-(--fan-turn) motion-safe:transition-[rotate,translate] motion-safe:duration-300 not-first:-ml-(--fan-overlap) data-[lifted=true]:rotate-0",
  row: "w-[clamp(9.5rem,42vw,15rem)] shrink-0 snap-center",
  grid: "mx-auto w-full",
};

const liftClass: Record<CardShowcaseLayout, string> = {
  fan: "hover:-translate-y-[8%] has-focus-visible:-translate-y-[8%] group-data-[lifted=true]:-translate-y-[14%] group-data-[lifted=true]:scale-150 sm:group-data-[lifted=true]:scale-125",
  row: "hover:-translate-y-2 has-focus-visible:-translate-y-2 group-data-[lifted=true]:-translate-y-3 group-data-[lifted=true]:scale-105",
  grid: "hover:-translate-y-2 has-focus-visible:-translate-y-2 group-data-[lifted=true]:-translate-y-3 group-data-[lifted=true]:scale-105",
};

const imageSizes: Record<CardShowcaseLayout, string> = {
  fan: "(min-width: 56rem) 13.5rem, 27vw",
  row: "(min-width: 36rem) 15rem, 42vw",
  grid: "(min-width: 64rem) 18vw, (min-width: 40rem) 30vw, 45vw",
};

/** Where card `index` of `count` sits in the fan: turned and dropped more the further it is from the middle. */
export function fanPlacement(index: number, count: number): { turn: number; drop: number } {
  const fromMiddle = index - (count - 1) / 2;
  return { turn: fromMiddle * FAN_TURN_DEGREES, drop: fromMiddle * fromMiddle * 3.2 };
}

/** The widest a card may be laid out, in CSS pixels, so its scan stays sharp on a 2x screen even when lifted. */
export function sharpWidthLimit(cards: readonly CardExample[], liftScale: number): number {
  const smallest = Math.min(...cards.map((card) => card.width));
  return Math.floor(smallest / 2 / liftScale);
}

export function CardShowcase({
  cards = cardExamples,
  layout = "fan",
  label = "Examples of cards we like to buy",
  captions,
  note = DEFAULT_NOTE,
  priority = false,
  className,
}: CardShowcaseProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  /** The id of the card a touch has lifted, if any. */
  const [lifted, setLifted] = useState<string | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastPointerType = useRef("");

  const showCaptions = layout !== "fan" && (captions ?? true);
  const widthLimit = cards.length > 0 ? sharpWidthLimit(cards, LIFT_SCALE[layout]) : undefined;
  const liftedCard = cards.find((card) => card.id === lifted);

  // A tap anywhere that is not the lifted card puts it back.
  useEffect(() => {
    if (lifted === null) return;
    function handlePointerDown(event: globalThis.PointerEvent) {
      const index = cards.findIndex((card) => card.id === lifted);
      const button = buttonRefs.current[index];
      if (button && event.target instanceof Node && button.contains(event.target)) return;
      setLifted(null);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [lifted, cards]);

  function handleIndexChange(next: number | null) {
    if (next !== null) openerRef.current = buttonRefs.current[next] ?? openerRef.current;
    setOpenIndex(next);
  }

  function handleClick(event: MouseEvent<HTMLButtonElement>, card: CardExample, index: number) {
    const pointerType = lastPointerType.current;
    lastPointerType.current = "";
    // `detail` is 0 for a keyboard press and for most assistive technology: those always open.
    const fingerTap = pointerType === "touch" && event.detail !== 0;
    if (fingerTap && lifted !== card.id) {
      setLifted(card.id);
      return;
    }
    setLifted(null);
    handleIndexChange(index);
  }

  const items: LightboxItem[] = cards.map((card) => ({
    id: card.id,
    src: card.src,
    width: card.width,
    height: card.height,
    alt: cardAlt(card),
    title: card.name,
    frame: "card",
    detail: (
      <>
        <p>
          {card.setName}, {card.number} ({card.year})
        </p>
        <p className="mt-2 flex flex-wrap gap-2">
          {card.language && card.language !== "English" ? <Chip tone="butter">{card.language}</Chip> : null}
          <Chip tone="aqua">{card.kind}</Chip>
        </p>
        {note ? <p className="mt-2 text-sm text-ink-soft">{note}</p> : null}
      </>
    ),
  }));

  // The fan's card width: as wide as fits the container, never more than 13.5rem.
  const fanSpan = 1 + Math.max(0, cards.length - 1) * FAN_STEP + 0.62;
  const fanStyle =
    layout === "fan"
      ? ({
          "--fan-w": `min(13.5rem, calc(96cqw / ${fanSpan.toFixed(2)}))`,
          "--fan-overlap": `calc(var(--fan-w) * ${FAN_STEP})`,
        } as CSSProperties)
      : undefined;

  return (
    // The fan measures itself against this wrapper (container query units).
    <div className={cn(layout === "fan" && "[container-type:inline-size]", className)}>
      <ul
        aria-label={label}
        data-lenis-prevent-horizontal={layout === "row" ? "" : undefined}
        className={listClass[layout]}
        style={fanStyle}
      >
        {cards.map((card, index) => {
          const isLifted = lifted === card.id;
          const place = layout === "fan" ? fanPlacement(index, cards.length) : null;
          return (
            <li
              key={card.id}
              data-lifted={isLifted ? "true" : undefined}
              className={cn(
                "group relative hover:z-10 has-focus-visible:z-10 data-[lifted=true]:z-20",
                itemClass[layout],
              )}
              style={
                {
                  maxWidth: widthLimit,
                  ...(place ? { "--fan-turn": `${place.turn}deg`, "--fan-drop": `${place.drop}%` } : null),
                } as CSSProperties
              }
            >
              <div
                className={cn(
                  "motion-safe:transition-[translate,scale] motion-safe:duration-300 motion-safe:ease-(--ease-pop)",
                  liftClass[layout],
                )}
              >
                <HoloCard idle={isLifted} tilt={layout === "fan" ? 0.7 : 1} className="shadow-float">
                  <Image
                    src={card.src}
                    // The button below names the card.
                    alt=""
                    width={card.width}
                    height={card.height}
                    sizes={imageSizes[layout]}
                    loading={priority ? "eager" : "lazy"}
                    className="h-auto w-full rounded-[var(--radius-card)]"
                  />
                  <button
                    ref={(element) => {
                      buttonRefs.current[index] = element;
                    }}
                    type="button"
                    aria-label={`${cardAlt(card)}. View larger`}
                    onPointerDown={(event) => {
                      lastPointerType.current = event.pointerType;
                    }}
                    onClick={(event) => handleClick(event, card, index)}
                    className="absolute inset-0 cursor-zoom-in rounded-[var(--radius-card)]"
                  />
                  {isLifted ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-[6%] bottom-[5%] grid size-7 place-items-center rounded-full border-2 border-pine bg-paper text-ink"
                    >
                      <MagnifyingGlassPlusIcon size={14} weight="bold" />
                    </span>
                  ) : null}
                </HoloCard>
              </div>

              {showCaptions ? (
                <div className="mt-3 text-center">
                  <p className="font-display leading-tight font-semibold text-ink">{card.name}</p>
                  <p className="mt-0.5 text-sm text-ink-soft">
                    {card.setName}, {card.number} ({card.year})
                  </p>
                  <p className="mt-2">
                    <Chip tone={card.language && card.language !== "English" ? "butter" : "aqua"}>
                      {cardBadge(card)}
                    </Chip>
                  </p>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {/* Tells screen-reader users on touch screens what the first tap did. */}
      <p role="status" className="visually-hidden">
        {liftedCard ? `${liftedCard.name} lifted. Tap again to see it larger.` : ""}
      </p>

      <Lightbox
        items={items}
        index={openIndex}
        onIndexChange={handleIndexChange}
        noun="card"
        returnFocusTo={openerRef}
      />
    </div>
  );
}
