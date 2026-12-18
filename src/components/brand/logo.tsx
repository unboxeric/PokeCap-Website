import type { CSSProperties } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import wordmark from "../../../public/brand/pokecap-wordmark.webp";

interface LogoProps {
  /** Rendered width in CSS pixels; height follows the wordmark's proportions. */
  width?: number;
  /**
   * Near the top of the page: load it straight away instead of waiting until
   * it scrolls near. At normal priority, so it does not compete with the
   * page's main photo.
   */
  eager?: boolean;
  /**
   * Load it straight away AND at high priority. Only for a logo that is the
   * biggest thing on the first screen (the page's largest paint).
   */
  priority?: boolean;
  className?: string;
}

/**
 * The PokeCap wordmark, cut from the owner's logo artwork, with a glossy glass
 * finish: a shine that sweeps across once on load and again on hover or
 * keyboard focus, and a faint mirror image underneath. Nothing white is left
 * sitting over the letters (no reflection along the top, and no still shine
 * for people who ask for reduced motion): it washed out the logo's colours.
 * All of it is CSS (.logo-gloss in globals.css), cut to the letters with the
 * wordmark itself as a mask, and purely decorative: the image's alt text is
 * the only thing a screen reader hears.
 */
export function Logo({ width = 148, eager = false, priority = false, className }: LogoProps) {
  const height = Math.round((width * wordmark.height) / wordmark.width);
  // The original wordmark file (34 KB, fetched once and cached for every logo on the site).
  const style = { "--logo-mask": `url("${wordmark.src}")` } as CSSProperties;
  return (
    <span className={cn("logo-gloss select-none", className)} style={style}>
      <Image
        src={wordmark}
        alt="PokeCap"
        width={width}
        height={height}
        loading={priority || eager ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        sizes={`${width}px`}
        className="h-auto"
        draggable={false}
      />
      <span aria-hidden="true" className="logo-gloss-glass">
        <span className="logo-gloss-shine" />
      </span>
      <span aria-hidden="true" className="logo-gloss-drop" />
    </span>
  );
}
