"use client";

/*
 * TextEffect: a heading whose words pop up one after another when it scrolls
 * into view.
 *
 * Adapted from Motion Primitives (https://motion-primitives.com),
 * components/core/text-effect.tsx. MIT License, Copyright (c) 2024 ibelick.
 *
 * Adapted for PokeCap:
 * - Plays when the heading scrolls into view (the original plays on mount),
 *   and the text is fully visible before JavaScript loads (see use-reveal.ts).
 * - Nothing moves for people who ask for reduced motion.
 * - Cut down to what the site uses: word-by-word or letter-by-letter, with
 *   one "pop" look that matches the logo lettering. The blur presets, the
 *   line mode and the exit animation were removed.
 * - Spaces stay ordinary text, so the heading wraps exactly as it would
 *   without the effect.
 * - Screen readers get the sentence once, as plain text; the animated pieces
 *   are hidden from them (as in the original).
 */
import { motion, type Variants } from "motion/react";
import { useRef } from "react";
import { useReveal } from "./use-reveal";

export interface TextEffectProps {
  children: string;
  /** Animate whole words (default) or single letters. */
  per?: "word" | "char";
  as?: "h2" | "h3" | "p";
  id?: string;
  className?: string;
  /** Seconds before the first piece moves. */
  delay?: number;
  /** Higher is faster: divides the gap between pieces. */
  speedReveal?: number;
}

const STAGGER = { word: 0.07, char: 0.03 } as const;

const item: Variants = {
  hidden: { opacity: 0, y: "0.45em", scale: 0.82, transition: { duration: 0 } },
  visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", duration: 0.55, bounce: 0.45 } },
};

export function TextEffect({
  children,
  per = "word",
  as: Tag = "p",
  id,
  className,
  delay = 0,
  speedReveal = 1,
}: TextEffectProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const state = useReveal(ref);
  const words = children.split(/\s+/).filter(Boolean);

  const container: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: STAGGER[per] / speedReveal, delayChildren: delay } },
  };

  return (
    <Tag id={id} className={className}>
      <span className="visually-hidden">{children}</span>
      <motion.span
        ref={ref}
        aria-hidden="true"
        initial={false}
        animate={state === "hidden" ? "hidden" : "visible"}
        variants={container}
      >
        {words.map((word, wordIndex) => (
          <span key={`${wordIndex}-${word}`}>
            {wordIndex > 0 ? " " : null}
            {per === "word" ? (
              <motion.span variants={item} className="inline-block">
                {word}
              </motion.span>
            ) : (
              <span className="inline-block whitespace-nowrap">
                {[...word].map((char, charIndex) => (
                  <motion.span key={charIndex} variants={item} className="inline-block">
                    {char}
                  </motion.span>
                ))}
              </span>
            )}
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}
