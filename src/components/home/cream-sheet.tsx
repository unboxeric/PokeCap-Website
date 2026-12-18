import type { ReactNode } from "react";
import { HomeAura } from "@/components/motion/home-aura";
import styles from "./cream-sheet.module.css";

/**
 * A full-width cream band with crimped top and bottom edges. On the home page
 * it groups "What we buy" and "What we look at" into one chapter, which
 * breaks up the long run of sections on the same background. A warm, slowly
 * drifting colour sits inside the sheet (HomeAura), clipped to its crimped
 * edges.
 */
export function CreamSheet({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate mt-20 pb-20 sm:mt-28 sm:pb-28">
      <div aria-hidden="true" className={`${styles.sheet} absolute inset-0 -z-10`}>
        <HomeAura tone="cream" />
      </div>
      {children}
    </div>
  );
}
