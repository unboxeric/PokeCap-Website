"use client";

/*
 * InView: plays a small animation the first time something scrolls into view.
 *
 * Adapted from Motion Primitives (https://motion-primitives.com),
 * components/core/in-view.tsx. MIT License, Copyright (c) 2024 ibelick.
 *
 * Adapted for PokeCap:
 * - The content is visible when the page arrives and is only tucked away once
 *   it is known to be off screen (see use-reveal.ts). The original starts
 *   hidden, which leaves a blank page until JavaScript has loaded.
 * - Nothing happens at all for people who ask for reduced motion.
 * - "once" is the default, and going back to "hidden" is instant.
 * - Two ready-made looks, `rise` and `press`. Use `press` for anything that
 *   holds Liquid Glass: it moves and scales but never changes opacity, which
 *   would stop the glass from seeing the page behind it.
 * - `as` is limited to the handful of elements the site needs, and a
 *   `className` and `delay` prop were added.
 */
import { motion, type Transition, type Variant } from "motion/react";
import { useRef, type ReactNode } from "react";
import { useReveal } from "./use-reveal";

interface RevealVariants {
  hidden: Variant;
  visible: Variant;
}

/** Fade up a little. For ordinary content. */
const rise: RevealVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

/** Press into place like a sticker. No opacity change, so it is safe around Liquid Glass. */
const press: RevealVariants = {
  hidden: { y: 22, scale: 0.955 },
  visible: { y: 0, scale: 1 },
};

const presets = { rise, press } as const;

/** Looked up from a fixed list, so no component is ever created while rendering. */
const tags = {
  div: motion.div,
  li: motion.li,
  section: motion.section,
} as const;

const defaultTransition: Transition = { type: "spring", duration: 0.6, bounce: 0.28 };

export interface InViewProps {
  children: ReactNode;
  /** A ready-made look. Ignored when `variants` is given. */
  preset?: keyof typeof presets;
  variants?: RevealVariants;
  transition?: Transition;
  /** Seconds to wait before moving in, to stagger neighbours. */
  delay?: number;
  viewOptions?: { margin?: string };
  as?: keyof typeof tags;
  /** Reveal once and stay (default). */
  once?: boolean;
  className?: string;
}

export function InView({
  children,
  preset = "rise",
  variants,
  transition = defaultTransition,
  delay = 0,
  viewOptions,
  as = "div",
  once = true,
  className,
}: InViewProps) {
  const ref = useRef<HTMLElement>(null);
  const state = useReveal(ref, { margin: viewOptions?.margin, once });
  const chosen = variants ?? presets[preset];
  const MotionTag = tags[as] as typeof motion.div;

  return (
    <MotionTag
      ref={ref as React.RefObject<HTMLDivElement | null>}
      className={className}
      // `false` means: draw the finished state on the server, with no animation on load.
      initial={false}
      animate={state === "hidden" ? "hidden" : "visible"}
      variants={{
        hidden: { ...(chosen.hidden as object), transition: { duration: 0 } },
        visible: { ...(chosen.visible as object), transition: { ...transition, delay } },
      }}
    >
      {children}
    </MotionTag>
  );
}
