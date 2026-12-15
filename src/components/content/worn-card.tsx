import { CardArt } from "@/components/cards/card-art";
import type { CardElement } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import styles from "./worn-card.module.css";

interface WornCardProps {
  /** Words printed on the illustrated card, such as "Near Mint". */
  name: string;
  /** 0 is a clean card; 4 is a damaged one. */
  wear: 0 | 1 | 2 | 3 | 4;
  element?: CardElement;
  className?: string;
}

/**
 * A generated card with wear drawn on top, for the condition guide: soft
 * corners, scratches, creases and, at the worst grade, a tear and a stain.
 *
 * It is an illustration, deliberately exaggerated so the difference between
 * grades is easy to see, and it is hidden from screen readers. The words next
 * to it must always describe the grade in full.
 */
export function WornCard({ name, wear, element = "water", className }: WornCardProps) {
  return (
    <div className={cn(styles.card, className)} data-wear={wear} aria-hidden="true">
      <CardArt
        product={{
          name,
          category: "singles",
          element,
          setName: null,
          cardNumber: null,
          gradingCompany: null,
          grade: null,
        }}
      />
      {wear > 0 ? (
        <>
          <span className={cn(styles.layer, styles.grime)} />
          <span className={cn(styles.layer, styles.stain)} />
          <span className={cn(styles.layer, styles.scratches)} />
          <span className={cn(styles.layer, styles.crease)} />
          <span className={cn(styles.layer, styles.edges)} />
        </>
      ) : null}
    </div>
  );
}
