"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Where a scroll reveal is up to.
 *
 * - "static":  how the page arrives from the server: fully shown. Anything
 *              already on screen when the page wakes up stays like this.
 * - "hidden":  the element is off screen and has been tucked away, ready to move in.
 * - "visible": it has scrolled into view and is moving (or has moved) into place.
 */
export type RevealState = "static" | "hidden" | "visible";

interface RevealOptions {
  /** Shrinks or grows the area that counts as "in view", like CSS margin. */
  margin?: string;
  /** Reveal once and stay put (the default), or hide again each time it leaves. */
  once?: boolean;
}

/**
 * Tells a component when to play its scroll reveal.
 *
 * Why not simply start hidden? Because then the content would be invisible
 * until JavaScript has loaded, and stay invisible if it never does. Here the
 * server sends everything visible; only elements that are off screen once the
 * page is running get hidden, where nobody can see the switch.
 *
 * People who ask for reduced motion never get the "hidden" state, so nothing
 * moves for them at all.
 */
export function useReveal(
  ref: RefObject<Element | null>,
  { margin = "0px 0px -10% 0px", once = true }: RevealOptions = {},
): RevealState {
  const [state, setState] = useState<RevealState>("static");

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.isIntersecting) {
          setState((current) => (current === "hidden" ? "visible" : current));
          if (once) observer.disconnect();
        } else {
          setState((current) => (current === "static" || !once ? "hidden" : current));
        }
      },
      { rootMargin: margin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, margin, once]);

  return state;
}
