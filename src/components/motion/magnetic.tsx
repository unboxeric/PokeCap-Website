"use client";

/*
 * Magnetic: whatever is inside leans a little towards the mouse pointer.
 *
 * Adapted from Motion Primitives (https://motion-primitives.com),
 * components/core/magnetic.tsx. MIT License, Copyright (c) 2024 ibelick.
 *
 * Adapted for PokeCap:
 * - Listens on its own element only. The original adds a mousemove listener
 *   to the whole document for every instance and has "parent" and "global"
 *   modes; those were removed.
 * - Does nothing for touch and pen input, or for people who ask for reduced
 *   motion.
 * - A firmer spring, so the button settles instead of wobbling.
 * - Use it on ONE main button per page. It wraps the button in an extra
 *   element and does not change what the button is or how it takes focus.
 */
import { motion, useMotionValue, useReducedMotion, useSpring, type SpringOptions } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

const SPRING: SpringOptions = { stiffness: 220, damping: 16, mass: 0.35 };

export interface MagneticProps {
  children: ReactNode;
  /** How far it leans: 0 is not at all, 1 follows the pointer exactly. */
  intensity?: number;
  springOptions?: SpringOptions;
  className?: string;
}

export function Magnetic({ children, intensity = 0.22, springOptions = SPRING, className }: MagneticProps) {
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, springOptions);
  const springY = useSpring(y, springOptions);

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - (rect.left + rect.width / 2)) * intensity);
    y.set((event.clientY - (rect.top + rect.height / 2)) * intensity);
  }

  function handleLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.div
      className={cn("inline-block", className)}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{ x: springX, y: springY }}
    >
      {children}
    </motion.div>
  );
}
