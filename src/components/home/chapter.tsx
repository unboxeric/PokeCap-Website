import type { ReactNode } from "react";
import { HomeAura, type AuraTone } from "@/components/motion/home-aura";
import { cn } from "@/lib/utils";

interface ChapterProps {
  /** The colour that drifts behind this chapter. */
  tone: AuraTone;
  /** Keep the colour still (for a chapter whose own artwork already moves). */
  still?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * A full-width stretch of the home page with its own soft, drifting colour
 * behind it (HomeAura). Groups one or two sections; it adds no landmark and
 * no heading of its own.
 *
 * `isolate` keeps the colour behind this chapter's content but in front of
 * the page's own backdrop. It does not stop Liquid Glass inside from seeing
 * the colour. `overflow-x-clip` stops pieces that slide in from the side
 * from widening the page on a phone; unlike `overflow: hidden` it leaves
 * sticky positioning (the pinned scroll story) working.
 */
export function Chapter({ tone, still, className, children }: ChapterProps) {
  return (
    <div className={cn("relative isolate overflow-x-clip", className)}>
      <HomeAura tone={tone} still={still} />
      {children}
    </div>
  );
}
