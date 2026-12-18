"use client";

/**
 * ActionCountUp: a whole number that counts up to its value once, the first
 * time it scrolls into view. Use it only for a number that is true (for
 * example the days until a booked show), never for a made-up statistic.
 *
 * Props:
 * - `value`: the number to show. The server renders it as is.
 * - `className`: styling for the number.
 *
 * Why it never blanks: the page arrives with the real value. Only when the
 * number starts off screen (useReveal's "hidden") is it set back to zero, out
 * of sight, so the count plays as it arrives. Under reduced motion it never
 * moves. The count writes straight to the text node, so React does not
 * re-render on every frame, and screen readers get the real value from a
 * hidden copy rather than the ticking one.
 */
import { animate } from "motion/react";
import { useEffect, useRef } from "react";
import { useReveal } from "./use-reveal";

export function ActionCountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const state = useReveal(ref, { margin: "0px 0px -15% 0px" });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (state === "hidden") {
      element.textContent = "0";
      return;
    }
    if (state !== "visible") return;
    const controls = animate(0, value, {
      duration: Math.min(1.2, 0.4 + value * 0.03),
      ease: "easeOut",
      onUpdate: (latest) => {
        element.textContent = String(Math.round(latest));
      },
    });
    return () => controls.stop();
  }, [state, value]);

  return (
    <span className={className}>
      <span ref={ref} aria-hidden="true" className="tabular-nums">
        {value}
      </span>
      <span className="visually-hidden">{value}</span>
    </span>
  );
}
