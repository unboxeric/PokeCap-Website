"use client";

import "lenis/dist/lenis.css";
import { ReactLenis, useLenis } from "lenis/react";
import { useEffect } from "react";

/**
 * Lenis eased scrolling for wheel and trackpad input, loaded only when
 * `smoothScroll` is on in src/config/site.ts. Touch scrolling stays native,
 * and Lenis itself scrolls 1:1 for people who ask for reduced motion.
 */
export function LenisRoot() {
  return (
    <>
      <ReactLenis root options={{ lerp: 0.2, wheelMultiplier: 1.1, anchors: true, autoRaf: true, stopInertiaOnNavigate: true }} />
      <LockListener />
    </>
  );
}

/** Pauses Lenis while an overlay holds the page still (see useScrollLock). */
function LockListener() {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    const onLock = (event: Event) => ((event as CustomEvent<boolean>).detail ? lenis.stop() : lenis.start());
    window.addEventListener("pokecap:scroll-lock", onLock);
    return () => window.removeEventListener("pokecap:scroll-lock", onLock);
  }, [lenis]);
  return null;
}
