import { useId } from "react";
import { cn } from "@/lib/utils";
import { FigureMarker, type MarkerSpot } from "./figure-marker";

/**
 * The "where to look" drawings on /guides/identify-a-pokemon-card: a
 * simplified card with dashed outlines around five places, each numbered.
 *
 *   1 name, 2 set mark, 3 collector number, 4 rarity mark, 5 copyright year
 *
 * The numbers match the order of `anatomyPoints` in
 * src/content/guides/identify-a-pokemon-card.ts, so keep the two in step.
 *
 * These are our own sketches. They copy no real card: the picture is a plain
 * colour field, the set mark is a plain square and the numbers are made up.
 * The drawing is hidden from screen readers; the numbered list beside it says
 * the same thing in words, so nothing depends on seeing it.
 */
export type AnatomyLayout = "older" | "newer";

/** Where each numbered marker sits, as a percentage of the card's width and height. */
const MARKERS: Record<AnatomyLayout, readonly MarkerSpot[]> = {
  older: [
    { number: 1, left: "-3%", top: "10.5%" },
    { number: 2, left: "103%", top: "55%" },
    { number: 3, left: "73%", top: "103%" },
    { number: 4, left: "103%", top: "91%" },
    { number: 5, left: "-3%", top: "92%" },
  ],
  newer: [
    { number: 1, left: "-3%", top: "10.5%" },
    { number: 2, left: "23%", top: "76.5%" },
    { number: 3, left: "45%", top: "76.5%" },
    { number: 4, left: "77%", top: "86.5%" },
    { number: 5, left: "-3%", top: "93.5%" },
  ],
};

/** A five-pointed star, about 3 units across, centred on (cx, cy). */
function Star({ cx, cy, className }: { cx: number; cy: number; className?: string }) {
  const points = Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? 1.7 : 0.72;
    const angle = (Math.PI / 5) * index - Math.PI / 2;
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
  return <polygon points={points} className={className} />;
}

/** The lines of rules text on a card, drawn as soft bars. */
function TextBars({ top }: { top: number }) {
  return (
    <g className="fill-ink/15">
      {[44, 50, 38, 47].map((width, index) => (
        <rect key={index} x="6.5" y={top + index * 4.4} width={width} height="1.9" rx="0.95" />
      ))}
    </g>
  );
}

export function CardAnatomyFigure({ layout, className }: { layout: AnatomyLayout; className?: string }) {
  const gradientId = useId();
  const older = layout === "older";

  return (
    // The padding leaves room for the markers, which sit a little outside the card.
    <div aria-hidden="true" className={cn("px-5 pt-2 pb-6", className)}>
      <div className="relative">
        {/* Drawn in a card's own proportions (63 by 88), so everything lines up at any size. */}
        <svg viewBox="0 0 63 88" focusable="false" className="block w-full overflow-visible font-display">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" className="[stop-color:var(--color-aqua)]" />
              <stop offset="1" className="[stop-color:var(--color-lagoon)]" />
            </linearGradient>
          </defs>

          {/* The card: a coloured border and a paper face. */}
          <rect
            x="0.5"
            y="0.5"
            width="62"
            height="87"
            rx="3"
            className={cn("stroke-pine", older ? "fill-butter" : "fill-mist")}
            strokeWidth="1"
          />
          <rect x="3.6" y="3.6" width="55.8" height="80.8" rx="1.6" className="fill-paper stroke-pine/40" strokeWidth="0.4" />

          {/* Name and, on the right, the number every card has there. */}
          <text x="6.5" y="10.8" fontSize="4.7" fontWeight="700" className="fill-ink">
            Card name
          </text>
          <rect x="47" y="7.4" width="9.5" height="3.6" rx="1.8" className="fill-ink/15" />

          {/* The picture: a plain colour field, not artwork. */}
          <rect x="6.5" y="13.4" width="50" height="31" rx="1.2" fill={`url(#${gradientId})`} className="stroke-pine" strokeWidth="0.6" />
          <circle cx="24" cy="25" r="6" className="fill-paper/55" />

          {older ? (
            <>
              {/* Set mark: on the right, just under the picture. */}
              <rect x="51.3" y="46.6" width="3.4" height="3.4" rx="0.7" className="fill-ink" />
              <TextBars top={53} />
              {/* Copyright line, then the number and the rarity mark in the bottom right corner. */}
              <text x="6.5" y="82" fontSize="2.7" fontWeight="600" className="fill-ink">
                © 1999
              </text>
              <rect x="17" y="80.2" width="9" height="1.5" rx="0.75" className="fill-ink/15" />
              <text x="52" y="82" fontSize="3.5" fontWeight="700" textAnchor="end" className="fill-ink">
                12/100
              </text>
              <Star cx={55.2} cy={80.8} className="fill-ink" />
            </>
          ) : (
            <>
              <TextBars top={48} />
              {/* One row in the bottom left corner: a letter in a box, the set code, the number, the rarity mark. */}
              <rect x="6.5" y="74.3" width="3.3" height="3.5" rx="0.6" className="fill-paper stroke-ink" strokeWidth="0.4" />
              <text x="8.15" y="77.1" fontSize="2.6" fontWeight="700" textAnchor="middle" className="fill-ink">
                A
              </text>
              <rect x="10.8" y="74.3" width="8.2" height="3.5" rx="0.6" className="fill-ink" />
              <text x="14.9" y="77.05" fontSize="2.5" fontWeight="700" textAnchor="middle" className="fill-paper">
                ABC
              </text>
              <text x="20.6" y="77.3" fontSize="3.3" fontWeight="700" className="fill-ink">
                012/100
              </text>
              <Star cx={38.2} cy={76.1} className="fill-ink" />
              <Star cx={41.6} cy={76.1} className="fill-ink" />
              {/* Copyright line at the very bottom. */}
              <text x="6.5" y="83.1" fontSize="2.5" fontWeight="600" className="fill-ink">
                © 2023
              </text>
              <rect x="16.4" y="81.4" width="12" height="1.4" rx="0.7" className="fill-ink/15" />
            </>
          )}

          {/* Dashed outlines around the five places. */}
          <g fill="none" className="stroke-ink" strokeWidth="0.7" strokeLinecap="round" strokeDasharray="1.8 1.6">
            <rect x="4.6" y="6.2" width="31" height="6.2" rx="1.6" />
            {older ? (
              <>
                <circle cx="53" cy="48.3" r="3.6" />
                <rect x="39.2" y="78.6" width="13.6" height="4.6" rx="1.4" />
                <circle cx="55.2" cy="80.8" r="2.6" />
                <rect x="5.2" y="78.6" width="22.4" height="4.6" rx="1.4" />
              </>
            ) : (
              <>
                <rect x="10.1" y="73.4" width="9.6" height="5.2" rx="1.4" />
                <rect x="20" y="73.4" width="15.6" height="5.2" rx="1.4" />
                <rect x="36" y="73.4" width="7.9" height="5.2" rx="1.4" />
                <rect x="5.2" y="80" width="24.4" height="4" rx="1.4" />
              </>
            )}
          </g>
        </svg>

        {MARKERS[layout].map((spot) => (
          <FigureMarker key={spot.number} spot={spot} />
        ))}
      </div>
    </div>
  );
}
