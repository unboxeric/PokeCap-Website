import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The numbered pieces the guide diagrams share: the small numbered dot that
 * sits on a drawing, and the numbered list beside it that says the same thing
 * in words. A drawing is always decoration (hidden from screen readers); the
 * list is the real content.
 */

export interface MarkerSpot {
  number: number;
  /** Position of the marker's centre, as a percentage of the drawing's width and height. */
  left: string;
  top: string;
}

/** A numbered dot on a drawing. Put it inside a `relative` box that wraps the drawing. */
export function FigureMarker({ spot }: { spot: MarkerSpot }) {
  return (
    <span
      className="absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-pine bg-butter font-display text-[0.8rem] leading-none font-bold text-ink shadow-sticker-sm"
      style={{ left: spot.left, top: spot.top }}
    >
      {spot.number}
    </span>
  );
}

export interface FigurePoint {
  /** Short name, shown as a small heading beside its number. */
  label: string;
  /** One or two sentences. */
  detail: ReactNode;
}

/**
 * The numbered list that goes with a drawing. Item 1 explains marker 1, and
 * so on. The headings are <h3>, so use it inside a section that has an <h2>.
 */
export function FigurePoints({ points, className }: { points: readonly FigurePoint[]; className?: string }) {
  return (
    // role="list" keeps the list announced as a list in Safari once the default numbers are styled away.
    <ol role="list" className={cn("flex flex-col gap-4", className)}>
      {points.map((point, index) => (
        <li key={point.label} className="flex gap-3.5">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full border-[length:var(--outline-width)] border-pine bg-butter font-display font-bold"
          >
            {index + 1}
          </span>
          <div className="min-w-0">
            <h3 className="display-sm">
              <span className="visually-hidden">{index + 1}. </span>
              {point.label}
            </h3>
            <p className="mt-1 text-ink-soft">{point.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
