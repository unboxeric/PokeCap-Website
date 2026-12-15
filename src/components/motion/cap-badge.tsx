/*
 * CapBadge: a bottle cap sticker (a crimped, scalloped disc with a thick pine
 * outline and a hard shadow) holding an icon. Decoration only: it is always
 * hidden from assistive technology, so put the meaning in nearby text.
 *
 * Props:
 *   children   the icon to show in the middle (a Phosphor icon works well).
 *   tone?      the cap's fill colour token: "caramel" (default), "aqua", "butter", "leaf", "berry", "bluebell".
 *   size?      "sm" (3rem), "md" (4.5rem, default) or "lg" (6.5rem).
 *   tilt?      degrees to turn the badge, for a hand-stuck look (default -8).
 *   className? extra classes for the wrapper.
 *
 * A Server Component: plain SVG and CSS, no JavaScript. On hover of the
 * nearest `.group` it gives a small springy twist (`.cap-badge` in globals.css),
 * which reduced motion turns off.
 */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CapBadgeTone = "caramel" | "aqua" | "butter" | "leaf" | "berry" | "bluebell";

const toneFill: Record<CapBadgeTone, string> = {
  caramel: "fill-caramel",
  aqua: "fill-aqua",
  butter: "fill-butter",
  leaf: "fill-leaf-soft",
  berry: "fill-berry-soft",
  bluebell: "fill-bluebell",
};

const sizes = { sm: "size-12", md: "size-[4.5rem]", lg: "size-[6.5rem]" } as const;
const iconSizes = { sm: "[&_svg]:size-6", md: "[&_svg]:size-9", lg: "[&_svg]:size-12" } as const;

/** 21 crimps around the rim, like a real crown cap. Built once, at module load. */
const CRIMPS = 21;
const capPath = (() => {
  const points: string[] = [];
  for (let i = 0; i < CRIMPS * 2; i++) {
    const angle = (Math.PI * i) / CRIMPS - Math.PI / 2;
    const radius = i % 2 === 0 ? 47 : 42;
    points.push(`${(50 + radius * Math.cos(angle)).toFixed(2)},${(50 + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return `M${points.join("L")}Z`;
})();

export function CapBadge({
  children,
  tone = "caramel",
  size = "md",
  tilt = -8,
  className,
}: {
  children: ReactNode;
  tone?: CapBadgeTone;
  size?: keyof typeof sizes;
  tilt?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("cap-badge relative inline-grid shrink-0 place-items-center", sizes[size], className)}
      style={{ "--cap-tilt": `${tilt}deg` } as CSSProperties}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
        {/* The hard offset shadow, then the cap, then an inner ring and a gloss streak. */}
        <path d={capPath} className="fill-pine" transform="translate(4 5)" />
        <path d={capPath} className={cn(toneFill[tone], "stroke-pine")} strokeWidth="4" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="31" fill="none" className="stroke-pine/35" strokeWidth="2.5" strokeDasharray="3 5" />
        <path d="M30 28 Q38 20 50 19" fill="none" className="stroke-white/80" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <span className={cn("relative text-ink", iconSizes[size])}>{children}</span>
    </span>
  );
}
