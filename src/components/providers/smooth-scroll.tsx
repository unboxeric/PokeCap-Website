"use client";

import "lenis/dist/lenis.css";
import { ReactLenis, useLenis } from "lenis/react";
import { useEffect, type ReactNode } from "react";

/**
 * Lenis smooth scrolling for wheel and trackpad input. Touch scrolling stays
 * native, and Lenis itself falls back to instant 1:1 scrolling for people who
 * ask for reduced motion.
 *
 * Overlays (cart drawer, mobile menu) should call useScrollLock(open) so the
 * page behind them stays put, and mark their own scrolling panel with the
 * data-lenis-prevent attribute.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <>
      <ReactLenis root options={{ lerp: 0.12, anchors: true, autoRaf: true, stopInertiaOnNavigate: true }} />
      {children}
    </>
  );
}

/** Pauses page scrolling while an overlay is open. */
export function useScrollLock(locked: boolean) {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis || !locked) return;
    lenis.stop();
    return () => lenis.start();
  }, [lenis, locked]);
}
