"use client";

/*
 * Scroll-linked movement for the home page.
 *
 * Everything here follows the reader: it is worked out from where an element
 * sits on the screen (motion's useScroll), never from a scroll event
 * listener, and the result is written straight to `transform`. React does
 * not re-render while you scroll. Nothing here touches opacity, so these are
 * safe to wrap round Liquid Glass.
 *
 * - useScrollStrength(): 0 on the server and under reduced motion, easing up
 *   to 1 once the browser is running and motion is welcome. Every effect is
 *   multiplied by it, so the page from the server matches the first frame and
 *   nothing jumps when JavaScript wakes up.
 * - <ScrollTilt>: starts in a pose (shifted, tilted, a little smaller) while
 *   its top edge is at the bottom of the screen, and settles into its normal
 *   place by the time it is a third of the way up.
 * - <ScrollSpin>: turns slowly as it crosses the screen, like a bottle cap
 *   being twisted. For decoration only.
 */
import { motion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { REDUCED_MOTION_QUERY } from "./environment";

/** 0 = still (server, reduced motion), 1 = moving. A motion value, so switching it never re-renders. */
export function useScrollStrength(): MotionValue<number> {
  const strength = useSpring(0, { stiffness: 60, damping: 20 });

  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const apply = () => (query.matches ? strength.jump(0) : strength.set(1));
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [strength]);

  return strength;
}

/** Fast at first, gentle at the end: things land rather than stop. */
function easeOut(progress: number) {
  const clamped = Math.min(1, Math.max(0, progress));
  return 1 - (1 - clamped) ** 3;
}

/** The pose an element starts in. Distances are pixels, angles degrees. */
export interface ScrollPose {
  x?: number;
  y?: number;
  rotate?: number;
  rotateX?: number;
  rotateY?: number;
  /** Extra scale at the start: -0.06 starts it 6% smaller. Keep it off big text panels (text blurs while scaling). */
  scale?: number;
}

interface ScrollTiltProps {
  children: ReactNode;
  from: ScrollPose;
  /**
   * Where on the screen the element's top edge has to reach before it has
   * fully settled, as a fraction of the screen height from the top. Default
   * 0.62: settled a bit above the middle.
   */
  settle?: number;
  className?: string;
  as?: "div" | "li";
}

const tags = { div: motion.div, li: motion.li } as const;

export function ScrollTilt({ children, from, settle = 0.62, className, as = "div" }: ScrollTiltProps) {
  const ref = useRef<HTMLElement>(null);
  // 0 when the element's top meets the bottom of the screen, 1 once it reaches `settle`.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", `start ${settle}`] });
  const strength = useScrollStrength();
  // How far from settled: 1 at the start, 0 once in place (and always 0 when still).
  const away = useTransform(() => {
    const value = (1 - easeOut(scrollYProgress.get())) * strength.get();
    // Snap the last sliver to exactly 0, so a settled element has no transform at all.
    return value < 0.002 ? 0 : value;
  });

  // One transform string rather than separate x / y / rotate values: once settled it is "none",
  // so the browser can drop the element's own layer instead of keeping an empty 3D one for good.
  const transform = useTransform(() => {
    const amount = away.get();
    if (amount === 0) return "none";
    const part = (value: number | undefined) => (value ?? 0) * amount;
    return (
      `perspective(1100px) translate3d(${part(from.x)}px, ${part(from.y)}px, 0) ` +
      `rotateX(${part(from.rotateX)}deg) rotateY(${part(from.rotateY)}deg) rotate(${part(from.rotate)}deg) ` +
      `scale(${1 + part(from.scale)})`
    );
  });
  // A layer of its own only while it is moving.
  const willChange = useTransform(() => (away.get() === 0 ? "auto" : "transform"));

  const Tag = tags[as];
  return (
    <Tag ref={ref as never} className={className} style={{ transform, willChange }}>
      {children}
    </Tag>
  );
}

interface ScrollSpinProps {
  children: ReactNode;
  /** Degrees turned while the element crosses the whole screen. Negative turns the other way. */
  turn?: number;
  className?: string;
}

export function ScrollSpin({ children, turn = 90, className }: ScrollSpinProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const strength = useScrollStrength();
  const rotate = useTransform(() => (scrollYProgress.get() - 0.5) * turn * strength.get());

  return (
    <motion.div ref={ref} className={className} style={{ rotate }}>
      {children}
    </motion.div>
  );
}
