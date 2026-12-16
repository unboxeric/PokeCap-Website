import { Fragment, type CSSProperties, type ElementType } from "react";
import { cn } from "@/lib/utils";

/** Letter fills and outlines in the order they appear in the PokeCap logo. */
const LETTERS = [
  { fill: "var(--color-aqua)", stroke: "var(--color-cocoa)" },
  { fill: "var(--color-bluebell)", stroke: "var(--color-cocoa)" },
  { fill: "var(--color-caramel)", stroke: "var(--color-cocoa)" },
  { fill: "var(--color-lagoon)", stroke: "var(--color-pine)" },
  { fill: "var(--color-caramel)", stroke: "var(--color-pine)" },
  { fill: "var(--color-aqua)", stroke: "var(--color-pine)" },
  { fill: "var(--color-teal)", stroke: "var(--color-pine)" },
] as const;

const TILTS = [-3, 2, -1.5, 2.5, -2, 1.5, -2.5];

/**
 * The letter-by-letter pop, in CSS only. The parent sets one animation for
 * all its letters, and each letter waits `--i` steps of 45ms before it plays.
 * It starts as soon as the styles arrive, with no JavaScript, and is switched
 * off for people who ask for reduced motion (the letters then simply show).
 */
const POP_IN = cn(
  "[&_.puff-letter]:animate-letter-pop",
  "[&_.puff-letter]:[animation-delay:calc(120ms_+_var(--i,0)_*_45ms)]",
  "motion-reduce:[&_.puff-letter]:[animation:none]",
);

interface PuffTextProps {
  text: string;
  as?: ElementType;
  /** Pop each letter in once, staggered. Use on one heading per page at most. */
  animate?: boolean;
  className?: string;
}

/**
 * Puffy, outlined, multi-colour lettering in the style of the logo.
 * Screen readers get the plain string once; the styled letters are hidden from them.
 * No hooks and no event handlers: it renders the same on the server and adds
 * nothing to the page's JavaScript work. The glass gloss on each letter is
 * CSS (.puff-letter::after); its one-off sweep starts when AmbientLight sees
 * the heading scroll into view.
 */
export function PuffText({ text, as: Tag = "span", animate = false, className }: PuffTextProps) {
  const words = text.split(" ").filter(Boolean);
  // Running letter offset per word, so colours continue across word breaks.
  const offsets = words.map((_, index) => words.slice(0, index).reduce((sum, word) => sum + [...word].length, 0));

  return (
    <Tag className={cn("puff", animate && POP_IN, className)}>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wordIndex) => (
          <Fragment key={`${word}-${wordIndex}`}>
            {wordIndex > 0 ? " " : null}
            <span className="inline-block whitespace-nowrap">
              {[...word].map((letter, letterIndex) => {
                const index = offsets[wordIndex] + letterIndex;
                const colours = LETTERS[index % LETTERS.length];
                const style = {
                  "--puff-fill": colours.fill,
                  "--puff-stroke": colours.stroke,
                  "--letter-tilt": `${TILTS[index % TILTS.length]}deg`,
                  // Staggers the glass sweep across the letters (see .puff-letter::after).
                  "--k": index,
                  ...(animate ? { "--i": index } : {}),
                } as CSSProperties;
                return (
                  <span key={letterIndex} className="puff-letter" style={style} data-letter={letter}>
                    {letter}
                  </span>
                );
              })}
            </span>
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
