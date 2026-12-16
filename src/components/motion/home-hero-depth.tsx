"use client";

/*
 * The hero artwork leaning back as you scroll away from it.
 *
 * Over the first screenful of scrolling the hand of cards tips back (a 3D
 * tilt), sinks a little behind the page (it moves slower than the words, so
 * it feels further away) and fans wider. The fanning is done in CSS from the
 * `--spread` number set here (0 at the top of the page, 1 a screen further
 * down); see card-fan.module.css and the bottle cap in hero.tsx.
 *
 * Transform only, written straight to the element by motion; React does not
 * re-render while you scroll. Under reduced motion everything stays put.
 */
import { motion, useScroll, useTransform } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useScrollStrength } from "./home-scroll";

/** Pixels of scrolling over which the hero art goes from resting to fully tipped back. */
const DEPTH = 760;

export function HeroDepth({ children, className }: { children: ReactNode; className?: string }) {
  const { scrollY } = useScroll();
  const strength = useScrollStrength();
  const progress = useTransform(() => Math.min(1, Math.max(0, scrollY.get() / DEPTH)) * strength.get());

  const y = useTransform(() => progress.get() * 110);
  const rotateX = useTransform(() => progress.get() * 22);
  const rotate = useTransform(() => progress.get() * -4);
  const scale = useTransform(() => 1 - progress.get() * 0.07);

  return (
    <motion.div
      className={cn("will-change-transform", className)}
      style={
        { y, rotateX, rotate, scale, transformPerspective: 1000, "--spread": progress } as unknown as CSSProperties
      }
    >
      {children}
    </motion.div>
  );
}
