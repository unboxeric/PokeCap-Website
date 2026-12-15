/*
 * Liquid Glass surface.
 *
 * The inset rim and the SVG refraction filter are adapted from the glass
 * primitives in Kokonut UI (https://kokonutui.com), MIT License,
 * Copyright (c) 2025 kokonutUI. See THIRD_PARTY_NOTICES.md.
 */
import type { ComponentProps, ElementType } from "react";
import { cn } from "@/lib/utils";

type GlassProps<T extends ElementType> = {
  /** The element to render. Defaults to a div. */
  as?: T;
  /** A clearer pane. Only for small decorative pieces over the page backdrop. */
  clear?: boolean;
  /** Bend what is behind the glass (Chromium only). Keep it to small pieces. */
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

/**
 * The SVG filter behind `refract`. Rendered once, in the root layout.
 * It draws nothing itself.
 */
export function LiquidGlassDefs() {
  return (
    <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute size-0">
      <defs>
        <filter
          id="pokecap-liquid-glass"
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves="1" seed="4" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="2" result="softNoise" />
          <feDisplacementMap in="SourceGraphic" in2="softNoise" scale="26" xChannelSelector="R" yChannelSelector="B" />
        </filter>
      </defs>
    </svg>
  );
}
