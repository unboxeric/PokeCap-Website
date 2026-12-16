"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./home-aura.module.css";

export type AuraTone = "dawn" | "mint" | "lagoon" | "butter" | "bluebell" | "cream";

interface HomeAuraProps {
  tone?: AuraTone;
  /** Keep the colour still even when motion is welcome (for a chapter whose own artwork already moves). */
  still?: boolean;
  className?: string;
}

/**
 * Soft drifting colour behind one chapter of the home page. Put it as the
 * first child of a `relative isolate` box; it fills that box and sits behind
 * everything else in it. Decoration only, so it is hidden from screen readers.
 *
 * It only drifts while it is on screen or about to be, so a long page never
 * has more than one or two of these moving at once. The look and the
 * reasons are in home-aura.module.css.
 */
export function HomeAura({ tone = "dawn", still = false, className }: HomeAuraProps) {
  const ref = useRef<HTMLDivElement>(null);
  // False on the server and until the browser says the chapter is in view.
  const [active, setActive] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setActive(entry.isIntersecting);
      },
      // Start a little before it scrolls in, so the first frame you see is already moving.
      { rootMargin: "160px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-active={active}
      className={cn(styles.aura, styles[tone], still && styles.still, className)}
    >
      <div className={styles.blobs} />
      <div className={styles.grain} />
    </div>
  );
}
