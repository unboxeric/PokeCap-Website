"use client";

/*
 * Parallax: whatever is inside drifts (and can zoom) a little as the page
 * scrolls past it, which makes a photo feel like it sits behind the page.
 *
 * Props:
 *   children
 *   shift?    how far it travels, in pixels, each way: it starts `shift` above
 *             its resting place and ends `shift` below as the element crosses
 *             the screen. Default 32. A negative number reverses the direction.
 *             Keep it small (16 to 60): this is seasoning.
 *   zoom?     extra scale at the moment it enters, easing back to 1 by the
 *             middle of the screen. 0.08 means it starts 8% larger. Default 0.
 *   cover?    true when the child is a background that must always fill a
 *             frame (a photo or video in a band). The moving layer is then
 *             made `shift` pixels taller than the frame at the top and bottom
 *             so no gap ever shows. The parent needs `relative` and
 *             `overflow-clip`. Default false.
 *   className?  for the moving element.
 *
 * How it works: motion's useScroll reads the real page scroll (which Lenis
 * moves), and the result is written straight to `transform`. React does not
 * re-render while you scroll.
 *
 * Reduced motion: no movement at all. The page also arrives from the server
 * with no offset, and the effect eases in once the browser is running, so
 * nothing jumps on load.
 */
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { REDUCED_MOTION_QUERY } from "./environment";

export interface ParallaxProps {
  children: ReactNode;
  shift?: number;
  zoom?: number;
  cover?: boolean;
  className?: string;
}

export function Parallax({ children, shift = 32, zoom = 0, cover = false, className }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);
  // 0 when the element's top edge meets the bottom of the screen, 1 when its bottom edge leaves the top.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  // 0 = effect off, 1 = effect on. A motion value, so switching it never re-renders.
  const strength = useSpring(0, { stiffness: 60, damping: 20 });

  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const apply = () => {
      if (query.matches) strength.jump(0);
      else strength.set(1);
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [strength]);

  const y = useTransform(() => (scrollYProgress.get() - 0.5) * 2 * shift * strength.get());
  const scale = useTransform(() => 1 + zoom * Math.max(0, 1 - scrollYProgress.get() * 2) * strength.get());

  return (
    <motion.div
      ref={ref}
      className={cn(cover ? "absolute inset-x-0" : "relative", className)}
      style={{
        y,
        scale: zoom === 0 ? undefined : scale,
        // A background layer is taller than its frame by the distance it travels.
        ...(cover ? { top: -Math.abs(shift), bottom: -Math.abs(shift) } : null),
      }}
    >
      {children}
    </motion.div>
  );
}
