import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A bottle cap seen from above: the "cap" in PokeCap. A real crown cap has
 * 21 flutes around its rim, so this one does too.
 *
 * Purely decorative. Put an icon inside as children and keep the meaning in
 * the text next to it.
 */

const FLUTES = 21;
const CENTRE = 60;

/** Scalloped outline: a rounded bump between each pair of inward points. */
function rimPath(valley: number, crest: number) {
  const point = (radius: number, angle: number) =>
    `${(CENTRE + radius * Math.cos(angle)).toFixed(2)} ${(CENTRE + radius * Math.sin(angle)).toFixed(2)}`;
  const step = (2 * Math.PI) / FLUTES;
  let path = `M${point(valley, 0)}`;
  for (let flute = 0; flute < FLUTES; flute += 1) {
    const start = flute * step;
    path += `Q${point(crest, start + step / 2)} ${point(valley, start + step)}`;
  }
  return `${path}Z`;
}

const RIM = rimPath(51, 61);
/** Finer flutes for a very large cap, where deep ones would look like a cloud. */
const RIM_FINE = rimPath(54.5, 60.5);

export type CapTone = "aqua" | "butter" | "caramel" | "lagoon" | "paper" | "bluebell";

const fills: Record<CapTone, string> = {
  aqua: "fill-aqua",
  butter: "fill-butter",
  caramel: "fill-caramel",
  lagoon: "fill-lagoon",
  paper: "fill-paper",
  bluebell: "fill-bluebell",
};

interface BottleCapProps {
  tone?: CapTone;
  /** Set the size here, for example "w-20". The cap is always square. */
  className?: string;
  /** Use the cocoa outline instead of pine (for caramel caps). */
  cocoa?: boolean;
  /** Draw shallower flutes. Use for caps bigger than a few hundred pixels. */
  fine?: boolean;
  /** Icon or short mark to sit in the middle of the cap. */
  children?: ReactNode;
}

export function BottleCap({ tone = "aqua", className, cocoa = false, fine = false, children }: BottleCapProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("relative inline-grid aspect-square shrink-0 place-items-center", className)}
    >
      <svg
        viewBox="0 0 120 120"
        focusable="false"
        className={cn(
          "absolute inset-0 h-full w-full overflow-visible",
          cocoa
            ? "stroke-cocoa drop-shadow-[3px_4px_0_var(--color-cocoa)]"
            : "stroke-pine drop-shadow-[3px_4px_0_var(--color-pine)]",
        )}
      >
        <path
          d={fine ? RIM_FINE : RIM}
          className={fills[tone]}
          strokeWidth="2.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {/* The flat top of the cap, and the gloss streak the logo letters have. */}
        <circle
          cx={CENTRE}
          cy={CENTRE}
          r={fine ? 47 : 42}
          fill="none"
          strokeWidth="1.5"
          strokeOpacity="0.35"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M29 46A34 34 0 0 1 50 28"
          fill="none"
          stroke="white"
          strokeOpacity="0.8"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
      {children ? <span className="relative grid place-items-center">{children}</span> : null}
    </span>
  );
}
