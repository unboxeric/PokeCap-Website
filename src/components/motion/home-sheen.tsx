"use client";

/*
 * A streak of light that slides across a Liquid Glass panel as the panel
 * scrolls past, like a window catching the sun as you walk by. It is the
 * "specular highlight" that makes the glass read as glass.
 *
 * Put it as the first child of a glass panel that has `overflow-clip`. It sits
 * above the glass tint and below the words, and only ever lightens what is
 * behind the text, so contrast can only go up. Transform only. Under reduced
 * motion it rests, still, near the top-left corner.
 */
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { useScrollStrength } from "./home-scroll";

/** Where the streak rests (as a % of its own width) when nothing moves. */
const REST = -40;

export function HomeSheen({ className }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const strength = useScrollStrength();
  // From off the left edge to off the right edge while the panel crosses the screen.
  const x = useTransform(() => {
    const travelling = -120 + scrollYProgress.get() * 300;
    return `${REST + (travelling - REST) * strength.get()}%`;
  });

  return (
    <motion.span
      ref={ref}
      aria-hidden="true"
      style={{ x }}
      className={cn(
        "pointer-events-none absolute inset-y-0 left-0 -z-10 w-[38%] will-change-transform",
        "bg-[linear-gradient(105deg,transparent_20%,rgb(255_255_255/0.55)_45%,rgb(255_255_255/0.15)_55%,transparent_75%)]",
        className,
      )}
    />
  );
}
