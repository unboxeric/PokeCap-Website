"use client";

/*
 * Two rows of real card photos laid out on a tilted table, sliding past each
 * other in opposite directions as the page scrolls. It sits behind the
 * "We pay by" glass panel on the home page and gives the glass something
 * colourful to look through.
 *
 * It is scenery: hidden from screen readers, never links, never prices. The
 * photos are the same examples as "Cards we love to see" (src/data/card-examples.ts).
 *
 * Keeping it light:
 * - The tilt is a still 3D transform on the table; only the two rows move,
 *   by `transform`, written by motion without React re-rendering.
 * - The photos load lazily at thumbnail size.
 * - The top and bottom fade into the page with a still mask, so there is no
 *   hard edge and no box.
 * - Reduced motion: the rows rest where they are.
 */
import Image from "next/image";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import type { CardExample } from "@/data/card-examples";
import { cn } from "@/lib/utils";
import { useScrollStrength } from "./home-scroll";

/** How far each row slides (in % of its own length) while the band crosses the screen. */
const TRAVEL = 22;
/** Where the rows rest, so the left end is always off screen whichever way they slide. */
const BASE = -20;

export function HomeCardRiver({ cards, className }: { cards: readonly CardExample[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const strength = useScrollStrength();
  const leftwards = useTransform(() => `${BASE + (scrollYProgress.get() - 0.5) * -TRAVEL * strength.get()}%`);
  const rightwards = useTransform(() => `${BASE + (scrollYProgress.get() - 0.5) * TRAVEL * strength.get()}%`);

  // Two rows from alternate cards, each repeated so it is always longer than the screen.
  const rows = [cards.filter((_, index) => index % 2 === 0), cards.filter((_, index) => index % 2 === 1)];

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        "pointer-events-none overflow-clip select-none [perspective:1400px]",
        "[mask-image:linear-gradient(transparent,#000_24%,#000_76%,transparent)]",
        className,
      )}
    >
      <div className="-ml-[30%] flex w-[160%] [transform:rotateX(20deg)_rotateZ(-7deg)] flex-col gap-4 sm:gap-6">
        {rows.map((row, rowIndex) => (
          <motion.ul
            key={rowIndex}
            role="list"
            style={{ x: rowIndex === 0 ? leftwards : rightwards }}
            className="flex w-max gap-4 will-change-transform sm:gap-6"
          >
            {[...row, ...row, ...row].map((card, index) => (
              <li
                key={`${card.id}-${index}`}
                className={cn(
                  "w-[clamp(6.5rem,12vw,10.5rem)] shrink-0",
                  index % 2 === 0 ? "rotate-[-2deg]" : "translate-y-[6%] rotate-[2.5deg]",
                )}
              >
                <Image
                  src={card.src}
                  alt=""
                  width={card.width}
                  height={card.height}
                  sizes="(min-width: 1024px) 168px, 104px"
                  loading="lazy"
                  className="aspect-[63/88] h-auto w-full rounded-[var(--radius-card)] object-cover shadow-float ring-2 ring-pine"
                />
              </li>
            ))}
          </motion.ul>
        ))}
      </div>
    </div>
  );
}
