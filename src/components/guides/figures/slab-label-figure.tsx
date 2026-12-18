import { useId } from "react";
import { cn } from "@/lib/utils";
import { FigureMarker, type MarkerSpot } from "./figure-marker";

/**
 * The "reading the label" drawing on /guides/graded-pokemon-cards: a
 * simplified graded card in its case (a slab), with four numbered places on
 * the label.
 *
 *   1 the grading company, 2 the card, 3 the grade, 4 the certification number
 *
 * The numbers match the order of `labelPoints` in
 * src/content/guides/graded-pokemon-cards.ts, so keep the two in step.
 *
 * It is our own sketch and copies no company's label: the company name, the
 * card and the certification number are all made up. The drawing is hidden
 * from screen readers; the numbered list beside it says the same in words.
 */
const MARKERS: readonly MarkerSpot[] = [
  { number: 1, left: "22%", top: "-1.5%" },
  { number: 2, left: "-4%", top: "17%" },
  { number: 3, left: "104%", top: "12%" },
  { number: 4, left: "104%", top: "25.7%" },
];

/** A few thin bars, like a barcode. */
function Barcode({ x, y }: { x: number; y: number }) {
  const bars = [0, 0.9, 1.5, 2.6, 3.2, 4.3, 5.2, 5.8, 6.9];
  return (
    <g className="fill-ink">
      {bars.map((offset, index) => (
        <rect key={offset} x={x + offset} y={y} width={index % 3 === 0 ? 0.55 : 0.3} height="2.6" />
      ))}
    </g>
  );
}

export function SlabLabelFigure({ className }: { className?: string }) {
  const gradientId = useId();
  return (
    // The padding leaves room for the markers, which sit a little outside the case.
    <div aria-hidden="true" className={cn("px-5 pt-4 pb-2", className)}>
      <div className="relative">
        <svg viewBox="0 0 63 110" focusable="false" className="block w-full overflow-visible font-display">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" className="[stop-color:var(--color-butter)]" />
              <stop offset="1" className="[stop-color:var(--color-caramel)]" />
            </linearGradient>
          </defs>

          {/* The case. */}
          <rect x="0.5" y="0.5" width="62" height="109" rx="4" className="fill-foam stroke-pine" strokeWidth="1" />

          {/* The label across the top. */}
          <rect x="3.5" y="3.5" width="56" height="29" rx="1.6" className="fill-paper stroke-ink" strokeWidth="0.6" />
          <text x="6.4" y="9.5" fontSize="3.1" fontWeight="700" className="fill-ink">
            GRADING CO.
          </text>
          <text x="6.4" y="16.2" fontSize="2.5" fontWeight="600" className="fill-ink">
            2004 SET NAME
          </text>
          <text x="6.4" y="19.9" fontSize="2.5" fontWeight="600" className="fill-ink">
            CARD NAME 12/100
          </text>
          <text x="6.4" y="23.6" fontSize="2.5" fontWeight="600" className="fill-ink">
            HOLO
          </text>
          <text x="56.4" y="9.2" fontSize="2.6" fontWeight="700" textAnchor="end" className="fill-ink">
            MINT
          </text>
          <text x="56.6" y="19.4" fontSize="11" fontWeight="700" textAnchor="end" className="fill-ink">
            9
          </text>
          <Barcode x={35.4} y={26.8} />
          <text x="56.6" y="29.1" fontSize="2.3" fontWeight="600" textAnchor="end" className="fill-ink">
            0000 0000
          </text>

          {/* The window, with a plain drawn card inside. */}
          <rect x="5.5" y="36" width="52" height="69" rx="2.4" className="fill-paper/70 stroke-pine/60" strokeWidth="0.6" />
          <rect x="10.5" y="40" width="42" height="59" rx="2.2" className="fill-butter stroke-pine" strokeWidth="0.7" />
          <rect x="13.2" y="42.7" width="36.6" height="53.6" rx="1.2" className="fill-paper" />
          <rect x="15.4" y="45.1" width="19" height="2.4" rx="1.2" className="fill-ink/30" />
          <rect x="15.4" y="49.5" width="32.2" height="21" rx="1" fill={`url(#${gradientId})`} className="stroke-pine" strokeWidth="0.5" />
          <circle cx="38" cy="57.5" r="4.4" className="fill-paper/60" />
          <g className="fill-ink/15">
            <rect x="15.4" y="74.5" width="28" height="1.7" rx="0.85" />
            <rect x="15.4" y="78.5" width="32" height="1.7" rx="0.85" />
            <rect x="15.4" y="82.5" width="24" height="1.7" rx="0.85" />
            <rect x="15.4" y="91.1" width="12" height="1.4" rx="0.7" />
            <rect x="39.6" y="91.1" width="8" height="1.4" rx="0.7" />
          </g>

          {/* Dashed outlines around the four places on the label. */}
          <g fill="none" className="stroke-ink" strokeWidth="0.7" strokeLinecap="round" strokeDasharray="1.8 1.6">
            <rect x="4.9" y="5.6" width="26" height="5.6" rx="1.4" />
            <rect x="4.9" y="12.6" width="27.4" height="12.6" rx="1.4" />
            <rect x="44.4" y="5.6" width="13.8" height="15.4" rx="1.4" />
            <rect x="34" y="25.4" width="24.2" height="5.4" rx="1.4" />
          </g>
        </svg>

        {MARKERS.map((spot) => (
          <FigureMarker key={spot.number} spot={spot} />
        ))}
      </div>
    </div>
  );
}
