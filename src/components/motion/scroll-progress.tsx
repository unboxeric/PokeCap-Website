"use client";

/*
 * ScrollProgress: a thin bar just under the header that fills as you read down
 * the page.
 *
 * Props:
 *   className?      extra classes for the fixed wrapper (for example a different `top`).
 *   springOptions?  how the bar eases after the scroll position (motion spring options).
 *
 * Mounted once, in src/app/layout.tsx, through LazyScrollProgress
 * (lazy-scroll-progress.tsx), which loads this file just after the page. It is
 * decoration (aria-hidden): the scrollbar already tells assistive technology
 * where the reader is.
 *
 * Adapted from Motion Primitives (https://motion-primitives.com),
 * components/core/scroll-progress.tsx. MIT License, Copyright (c) 2024 ibelick.
 *
 * Adapted for PokeCap:
 * - Positioned for this site: fixed under the floating header pill, as wide as
 *   the pill's straight part, with a faint track.
 * - The fill slides in (translateX) instead of stretching (scaleX), so its
 *   rounded end stays round.
 * - Invisible at the very top of a page and on pages too short to scroll (the
 *   original shows a full bar there), fading in over the first few pixels.
 * - Hidden for people who ask for reduced motion (`motion-reduce:hidden`).
 * - Page scrolling only: the `containerRef` option was removed. Lenis moves the
 *   real page scroll, which is what `useScroll` reads, so no adapter is needed.
 */
import { motion, useScroll, useSpring, useTransform, type SpringOptions } from "motion/react";
import { cn } from "@/lib/utils";

const DEFAULT_SPRING: SpringOptions = { stiffness: 200, damping: 50, restDelta: 0.001 };

export interface ScrollProgressProps {
  className?: string;
  springOptions?: SpringOptions;
}

export function ScrollProgress({ className, springOptions }: ScrollProgressProps) {
  const { scrollY, scrollYProgress } = useScroll();
  const eased = useSpring(scrollYProgress, { ...DEFAULT_SPRING, ...springOptions });
  const x = useTransform(eased, (value) => `${(Math.min(1, Math.max(0, value)) - 1) * 100}%`);
  // scrollY stays 0 on a page that cannot scroll, which keeps the bar hidden there.
  const opacity = useTransform(scrollY, [0, 48], [0, 1]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-x-0 top-[calc(var(--header-height)+0.6rem)] z-30 motion-reduce:hidden",
        className,
      )}
    >
      <div className="shell">
        <motion.div className="mx-6 h-1 overflow-hidden rounded-full bg-pine/15 sm:mx-8" style={{ opacity }}>
          <motion.div className="h-full w-full rounded-full bg-teal" style={{ x }} />
        </motion.div>
      </div>
    </div>
  );
}
