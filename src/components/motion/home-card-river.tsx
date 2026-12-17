"use client";

/*
 * Two rows of real card photos laid out on a tilted table, sliding past each
 * other in opposite directions as the page scrolls. It sits behind the
 * "We pay by" glass panel on the home page and gives the glass something
 * colourful to look through.
 *
 * It is scenery: hidden from screen readers, never links, never prices. The
 * pay band gives it every card photo on the site (src/components/home/pay-band.tsx).
 *
 * No card twice on screen (the owner asked for no repeats): the photos are
 * dealt into two rows (every other photo), so the 20 photos make two rows of
 * 10 different cards. Each row is laid out three times end to end, so it
 * always reaches past both edges of the window while it slides, and the
 * cards grow with the window (12% of its width, up to 18rem), so one run of
 * 10 is wider than the window and the repeat stays off screen. That holds
 * for windows up to about 2600px wide. With fewer photos the rows get
 * shorter and a card can show twice.
 *
 * Keeping it light:
 * - The table's tilt is a flat (2D) transform: turned a little and squashed
 *   a little, with the far row slightly smaller than the near one. It used
 *   to be a real 3D tilt with perspective, which looked the same but made
 *   the browser draw the whole river through a 3D pass on every scrolled
 *   frame, which cost more than the flat version for the same picture.
 * - Only the two rows move, by `transform`, written by motion without React
 *   re-rendering.
 * - The photos load lazily, at the same size as the card photos elsewhere on
 *   the page (CARD_IMAGE_SIZES), so the browser reuses the files it already has.
 * - The top and bottom fade into the page with a still mask, so there is no
 *   hard edge and no box.
 * - Reduced motion: the rows rest where they are.
 */
import Image from "next/image";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { CARD_IMAGE_SIZES } from "@/components/cards/card-art";
import { cn } from "@/lib/utils";
import { useScrollStrength } from "./home-scroll";

/** How far each row slides (in % of its own length) while the band crosses the screen. */
const TRAVEL = 22;
/** Where the rows rest, so the left end is always off screen whichever way they slide. */
const BASE = -20;
/**
 * The far (top) row is drawn a little smaller and the near (bottom) row a little
 * larger, which is what the old 20 degree tilt in perspective did, without 3D.
 */
const ROW_DEPTH = ["scale-[0.94]", "scale-[1.06]"] as const;

interface HomeCardRiverProps {
  /**
   * The card photos, as paths under public/ (for example "/cards/charizard-ex-151.webp"),
   * each listed once. Each is shown in a card-shaped frame, so their pixel sizes are not needed.
   */
  photos: readonly string[];
  className?: string;
}

export function HomeCardRiver({ photos, className }: HomeCardRiverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const strength = useScrollStrength();
  const leftwards = useTransform(() => `${BASE + (scrollYProgress.get() - 0.5) * -TRAVEL * strength.get()}%`);
  const rightwards = useTransform(() => `${BASE + (scrollYProgress.get() - 0.5) * TRAVEL * strength.get()}%`);

  // Two rows from alternate photos, so neither row has a card the other has.
  const rows = [photos.filter((_, index) => index % 2 === 0), photos.filter((_, index) => index % 2 === 1)];

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        "pointer-events-none overflow-clip select-none",
        "[mask-image:linear-gradient(transparent,#000_24%,#000_76%,transparent)]",
        className,
      )}
    >
      {/* scaleY(0.94) is how much a 20 degree tilt away from you shortens the table. */}
      <div className="-ml-[30%] flex w-[160%] [transform:scaleY(0.94)_rotate(-7deg)] flex-col gap-4 sm:gap-6">
        {rows.map((row, rowIndex) => (
          <div key={rowIndex} className={ROW_DEPTH[rowIndex % 2]}>
            <motion.ul
              role="list"
              style={{ x: rowIndex === 0 ? leftwards : rightwards }}
              className="flex w-max gap-4 will-change-transform sm:gap-6"
            >
              {/* Three runs of the row end to end, so it reaches past the right edge at either end of the slide. */}
              {[...row, ...row, ...row].map((src, index) => (
                <li
                  key={`${src}-${index}`}
                  className={cn(
                    "relative aspect-[63/88] w-[clamp(6.5rem,12vw,18rem)] shrink-0",
                    index % 2 === 0 ? "rotate-[-2deg]" : "translate-y-[6%] rotate-[2.5deg]",
                  )}
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    sizes={CARD_IMAGE_SIZES}
                    loading="lazy"
                    className="rounded-[var(--radius-card)] object-cover shadow-float ring-2 ring-pine"
                  />
                </li>
              ))}
            </motion.ul>
          </div>
        ))}
      </div>
    </div>
  );
}
