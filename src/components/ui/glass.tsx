/*
 * Liquid Glass surface.
 *
 * The inset rim is adapted from the glass primitives in Kokonut UI (https://kokonutui.com), MIT License,
 * Copyright (c) 2025 kokonutUI. See THIRD_PARTY_NOTICES.md.
 */
import type { ComponentProps, ElementType } from "react";
import { cn } from "@/lib/utils";

type GlassProps<T extends ElementType> = {
  /** The element to render. Defaults to a div. */
  as?: T;
  /** A clearer pane. Only for small decorative pieces over the page backdrop. */
  clear?: boolean;
  /** A brighter rim, for the small showpiece badge. (It used to bend the backdrop; that was removed for speed.) */
  refract?: boolean;
} & Omit<ComponentProps<T>, "as">;

/**
 * A see-through surface with a bright rim, used as an accent: the header bar,
 * the schedule cards and the hero badge. It keeps the sticker outline and
 * shadow. Put only `text-ink` text on it.
 *
 * Do not fade it in with opacity (or give it a filter): while an element or
 * one of its parents is partly transparent, the glass cannot see the page
 * behind it. Move or scale it into place instead.
 */
export function Glass<T extends ElementType = "div">({ as, clear, refract, className, ...props }: GlassProps<T>) {
  const Tag: ElementType = as ?? "div";
  return (
    <Tag
      className={cn("sticker glass text-ink", clear && "glass-clear", refract && "glass-refract", className)}
      {...props}
    />
  );
}
