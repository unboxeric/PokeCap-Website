"use client";

/*
 * The hero artwork leaning back as you scroll away from it.
 *
 * Once the artwork's middle passes the middle of the screen, and until it has
 * scrolled off the top, the hand of cards tips back (a 3D tilt), sinks a
 * little behind the page (it moves slower than the words, so it feels further
 * away) and fans wider. Measured from the artwork itself, so on a phone,
 * where the hand sits below the words, nothing happens until it is in view.
 * The fanning is done in CSS from the `--spread` number set here (0 at rest,
 * 1 as it leaves the screen); see card-fan.module.css and the bottle caps in
 * hero.tsx.
 *
 * Transform only, written straight to the element by motion; React does not
 * re-render while you scroll. Under reduced motion everything stays put.
 */
import { motion, useScroll, useTransform } from "motion/react";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { useScrollStrength } from "./home-scroll";

export function HeroDepth({ children, className }: { children: ReactNode; className?: string }) {
  // Measured on a still outer box, so the tilt never feeds back into the measurement.
  const ref = useRef<HTMLDivElement>(null);
  // 0 while the art's middle is at or below the middle of the screen, 1 once its bottom leaves the top.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["center center", "end start"] });
  const strength = useScrollStrength();
  const progress = useTransform(() => scrollYProgress.get() * strength.get());

  // "none" at rest, so the artwork keeps no 3D layer of its own until it starts to move.
  const transform = useTransform(() => {
    const amount = progress.get();
    if (amount < 0.002) return "none";
    return `perspective(1000px) translate3d(0, ${amount * 110}px, 0) rotateX(${amount * 22}deg) rotate(${amount * -4}deg) scale(${1 - amount * 0.07})`;
  });
  const willChange = useTransform(() => (progress.get() < 0.002 ? "auto" : "transform"));

  return (
    <div ref={ref} className={className}>
      <motion.div
        className="relative"
        style={{ transform, willChange, "--spread": progress } as unknown as CSSProperties}
      >
        {children}
      </motion.div>
    </div>
  );
}
