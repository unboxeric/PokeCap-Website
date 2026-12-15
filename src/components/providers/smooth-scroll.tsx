"use client";

import dynamic from "next/dynamic";
import { useEffect, type ReactNode } from "react";
import { siteConfig } from "@/config/site";

/**
 * Scrolling.
 *
 * By default the page scrolls the browser's own way: it runs off the main
 * thread, so it stays smooth and instant even while the page is busy. Setting
 * `smoothScroll: true` in src/config/site.ts adds Lenis, which eases mouse
 * wheel scrolling for a floatier feel at the cost of a little speed. Lenis is
 * only downloaded when that setting is on.
 */
const LenisRoot = dynamic(() => import("./lenis-root").then((module) => module.LenisRoot), { ssr: false });

export function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <>
      {siteConfig.smoothScroll ? <LenisRoot /> : null}
      {children}
    </>
  );
}

/** How many open overlays are holding the page still. */
let locks = 0;

/**
 * Stops the page behind an overlay (menu, lightbox) from scrolling while it
 * is open. The overlay's own scrolling panel should carry the
 * data-lenis-prevent attribute so it keeps scrolling when Lenis is on.
 */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const root = document.documentElement;
    locks += 1;
    root.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("pokecap:scroll-lock", { detail: true }));
    return () => {
      locks -= 1;
      if (locks > 0) return;
      root.style.overflow = "";
      window.dispatchEvent(new CustomEvent("pokecap:scroll-lock", { detail: false }));
    };
  }, [locked]);
}
