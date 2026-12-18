/*
 * SquiggleRule: a hand-drawn wavy line with a little bottle cap on each end,
 * used under a page title or between sections. Decoration only (aria-hidden).
 *
 * Props:
 *   tone?      "teal" (default), "caramel" or "lagoon": the line's colour token.
 *   className? extra classes; set the width here (it fills its box, height is fixed).
 *
 * A Server Component: inline SVG, no JavaScript, no animation.
 */
import { cn } from "@/lib/utils";

const strokes = { teal: "stroke-teal", caramel: "stroke-caramel-deep", lagoon: "stroke-lagoon" } as const;
const fills = { teal: "fill-aqua", caramel: "fill-caramel", lagoon: "fill-bluebell" } as const;

export function SquiggleRule({ tone = "teal", className }: { tone?: keyof typeof strokes; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 20"
      preserveAspectRatio="none"
      className={cn("block h-5 w-full max-w-60 overflow-visible", className)}
    >
      <path
        d="M14 10 Q24 2 34 10 T54 10 T74 10 T94 10 T114 10 T134 10 T154 10 T174 10 T194 10 T214 10 T226 10"
        fill="none"
        className={strokes[tone]}
        strokeWidth="4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx="7"
        cy="10"
        r="6"
        className={cn(fills[tone], "stroke-pine")}
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx="233"
        cy="10"
        r="6"
        className={cn(fills[tone], "stroke-pine")}
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
