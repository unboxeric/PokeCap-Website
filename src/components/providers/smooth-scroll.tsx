"use client";

import { ReactLenis } from "lenis/react";
import { useSyncExternalStore, type ReactNode } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(callback: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

/**
 * Lenis smooth scrolling for wheel and trackpad input. It is switched off
 * entirely for people who ask for reduced motion, and touch scrolling always
 * stays native. Scrollable overlays opt out with the data-lenis-prevent attribute.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const reduced = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => true,
  );

  return (
    <>
      {reduced ? null : <ReactLenis root options={{ lerp: 0.12, anchors: true, autoRaf: true }} />}
      {children}
    </>
  );
}
