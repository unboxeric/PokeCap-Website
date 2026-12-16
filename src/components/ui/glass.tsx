/*
 * Liquid Glass surface.
 *
 * The inset rim is adapted from the glass primitives in Kokonut UI (https://kokonutui.com), MIT License,
 * Copyright (c) 2025 kokonutUI. See THIRD_PARTY_NOTICES.md.
 */
import type { ComponentProps, ElementType } from "react";
import { cn } from "@/lib/utils";

/**
 * The kinds of pane (the classes live in src/app/globals.css):
 * - "panel": a surface for text, with a specular highlight. Page headers, boxes, form frames.
 * - "tile":  a panel that lifts, and whose highlight glides, under the pointer or keyboard focus.
 * - "chip":  a small pill label; pair it with the `chip` class.
 * Leave it out for the plain pane (the header bar, the schedule cards).
 */
export type GlassVariant = "panel" | "tile" | "chip";

type GlassProps<T extends ElementType> = {
  /** The element to render. Defaults to a div. */
  as?: T;
  /** The kind of pane. See GlassVariant. */
  variant?: GlassVariant;
  /** A more frosted pane, for dark or busy backdrops (the footer, the mobile menu). */
  strong?: boolean;
  /** A clearer pane. Only for small decorative pieces over the page backdrop. */
  clear?: boolean;
  /** A brighter rim, for the small showpiece badge. (It used to bend the backdrop; that was removed for speed.) */
  refract?: boolean;
  /** Drop the sticker outline and shadow, for a pane that brings its own border. */
  bare?: boolean;
} & Omit<ComponentProps<T>, "as">;

/**
 * A see-through surface with a bright rim, the site's main surface style. It
 * keeps the sticker outline and shadow unless `bare` is set. Put only
 * `text-ink` text on it, and something colourful behind it: wrap a group of
 * panes in an element with the `glass-stage` class if the page behind is plain.
 *
 * Never put glass inside glass, and do not fade it in with opacity (or give it
 * a filter): while an element or one of its parents is partly transparent,
 * the glass cannot see the page behind it. Move or scale it into place instead.
 */
export function Glass<T extends ElementType = "div">({
  as,
  variant,
  strong,
  clear,
  refract,
  bare,
  className,
  ...props
}: GlassProps<T>) {
  const Tag: ElementType = as ?? "div";
  return (
    <Tag
      className={cn(
        !bare && "sticker",
        "glass text-ink",
        variant && `glass-${variant}`,
        strong && "glass-strong",
        clear && "glass-clear",
        refract && "glass-refract",
        className,
      )}
      {...props}
    />
  );
}

/** The classes of a glass pane, for elements that cannot be wrapped in <Glass> (a Radix part, a Link). */
export function glassClass(variant?: GlassVariant, { strong = false, bare = false } = {}) {
  return cn(!bare && "sticker", "glass text-ink", variant && `glass-${variant}`, strong && "glass-strong");
}
