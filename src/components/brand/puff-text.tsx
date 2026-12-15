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
 */
export function PuffText({ text, as: Tag = "span", animate = false, className }: PuffTextProps) {
  const words = text.split(" ").filter(Boolean);
  // Running letter offset per word, so colours continue across word breaks.
  const offsets = words.map((_, index) => words.slice(0, index).reduce((sum, word) => sum + [...word].length, 0));

  return (
    <Tag className={cn("puff", className)}>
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
                  animationDelay: animate ? `${120 + index * 45}ms` : undefined,
                } as CSSProperties;
                return (
                  <span key={letterIndex} className={cn("puff-letter", animate && "animate-letter-pop")} style={style}>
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
