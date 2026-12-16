import type { ReactNode } from "react";
import styles from "./cream-sheet.module.css";

/**
 * A full-width cream band with crimped top and bottom edges. On the home page
 * it groups "What we buy" and "What we look at" into one chapter, which
 * breaks up the long run of sections on the same background.
 */
export function CreamSheet({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate mt-20 pb-20 sm:mt-28 sm:pb-28">
      <div aria-hidden="true" className={`${styles.sheet} absolute inset-0 -z-10`} />
      {children}
    </div>
  );
}
