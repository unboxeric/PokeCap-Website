import { CardArt } from "@/components/cards/card-art";
import { cn } from "@/lib/utils";

/**
 * Where each numbered marker sits on the card, as a percentage of the card's
 * width and height. The numbers match the order of `checkSteps` in
 * src/content/condition-guide.ts: corners, edges, surface, creases.
 */
const MARKERS = [
  { number: 1, left: "5%", top: "4%" },
  { number: 2, left: "98%", top: "46%" },
  { number: 3, left: "50%", top: "30%" },
  { number: 4, left: "22%", top: "76%" },
] as const;

/**
 * The "where to look" picture on the condition guide: a drawn card with dashed
 * outlines around the four places wear shows up, each with a number.
 *
 * It is an illustration and is hidden from screen readers. The numbered list
 * next to it says the same thing in words, so nothing depends on seeing it.
 */
export function CheckFigure({ className }: { className?: string }) {
  return (
    // The padding leaves room for the corner outlines, which sit a little outside the card.
    <div aria-hidden="true" className={cn("p-3.5", className)}>
      <div className="relative">
        <CardArt product={{ name: "Your card", category: "singles", element: "grass" }} />

        {/* Drawn in the card's own proportions (63 by 88), so the outlines line up at any size. */}
        <svg
          viewBox="0 0 63 88"
          focusable="false"
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="1"
          strokeLinecap="round"
          strokeDasharray="2.2 2"
        >
          {/* 1. The four corners. */}
          <circle cx="3.4" cy="3.6" r="5.2" />
          <circle cx="59.6" cy="3.6" r="5.2" />
          <circle cx="3.4" cy="84.4" r="5.2" />
          <circle cx="59.6" cy="84.4" r="5.2" />
          {/* 2. Along an edge. */}
          <rect x="59.4" y="14" width="5.4" height="56" rx="2.7" />
          {/* 3. The surface. */}
          <ellipse cx="31.5" cy="34" rx="17" ry="15" />
          {/* 4. A crease across the card. */}
          <path d="M5 73 L32 56" strokeWidth="1.4" strokeDasharray="none" />
          <path d="M5 73 L32 56" stroke="var(--color-paper)" strokeWidth="0.5" strokeDasharray="none" />
        </svg>

        {MARKERS.map((marker) => (
          <span
            key={marker.number}
            className="absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-pine bg-butter font-display text-sm leading-none font-bold text-ink shadow-sticker-sm"
            style={{ left: marker.left, top: marker.top }}
          >
            {marker.number}
          </span>
        ))}
      </div>
    </div>
  );
}
