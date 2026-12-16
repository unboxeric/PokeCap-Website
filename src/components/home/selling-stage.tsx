"use client";

import Image from "next/image";
import { motion } from "motion/react";
import type { CSSProperties } from "react";
import { CARD_IMAGE_SIZES } from "@/components/cards/card-art";
import { HoloCard } from "@/components/cards/holo-card";
import { useScenes } from "@/components/motion/sticky-scenes";
import type { CardExample } from "@/data/card-examples";

/**
 * The pinned picture beside "How selling works": a small stack of real card
 * photos. The card for the step being read comes to the top of the pile and
 * the others tuck in behind it, and a rail beside the pile fills as the
 * reader moves through the steps.
 *
 * It only appears in the pinned layout (a roomy screen, motion welcome).
 * Everywhere else it renders nothing and the four steps are plain panels.
 * It is decoration: the steps carry the words, so it is hidden from screen
 * readers. Only transform and opacity change, and only when the step changes.
 */
export function SellingStage({ cards }: { cards: readonly CardExample[] }) {
  const { pinned, active, count, progress } = useScenes();
  if (!pinned || cards.length === 0) return null;

  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-10 pl-[8%] lg:gap-16">
      <div className="relative aspect-[63/88] w-[min(17rem,28vw)]">
        {cards.map((card, index) => {
          // 0 is the card on top; higher numbers sit further back in the pile.
          const depth = (index - (active % cards.length) + cards.length) % cards.length;
          return (
            <div
              key={card.id}
              className="absolute inset-0 transition-[translate,rotate,scale] duration-500 ease-(--ease-settle)"
              style={
                {
                  zIndex: cards.length - depth,
                  translate: `${depth * -7}% ${depth * -4}%`,
                  rotate: `${depth === 0 ? -3 : depth * -4}deg`,
                  scale: `${1 - depth * 0.05}`,
                } as CSSProperties
              }
            >
              <HoloCard tilt={depth === 0 ? 0.6 : 0} className="shadow-float">
                <Image
                  src={card.src}
                  alt=""
                  width={card.width}
                  height={card.height}
                  sizes={CARD_IMAGE_SIZES}
                  loading="lazy"
                  className="aspect-[63/88] h-auto w-full rounded-[var(--radius-card)] object-cover shadow-[0_0_0_2px_var(--color-pine)]"
                />
              </HoloCard>
            </div>
          );
        })}
      </div>

      {/* The rail: one notch per step, filled as far as the reader has scrolled. */}
      <div className="relative h-56 w-2.5 overflow-clip rounded-full border-2 border-pine bg-paper">
        <motion.div style={{ scaleY: progress }} className="absolute inset-0 origin-top bg-teal" />
        {Array.from({ length: count - 1 }, (_, notch) => (
          <span
            key={notch}
            className="absolute inset-x-0 h-0.5 bg-pine/40"
            style={{ top: `${((notch + 1) / count) * 100}%` }}
          />
        ))}
      </div>
    </div>
  );
}
