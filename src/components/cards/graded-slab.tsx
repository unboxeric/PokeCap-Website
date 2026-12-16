import Image from "next/image";
import type { CSSProperties } from "react";
import { CARD_IMAGE_SIZES } from "@/components/cards/card-art";
import type { CardExample } from "@/data/card-examples";
import type { GradedExample } from "@/data/product-examples";
import { cn } from "@/lib/utils";
import styles from "./graded-slab.module.css";

/**
 * A graded card in its case (a "slab"), drawn in CSS around a real card photo.
 *
 *   <GradedSlab card={card} grade={10} gradeLabel="GEM MINT" />
 *
 * The case and its label are our own drawing: no grading company's name,
 * logo or label design. The label says "Example" because the grade on it is
 * one we chose to show what a label looks like, not a real grade given to
 * that card. Like every card on the site, it is never stock and never priced.
 *
 * Pass `label` to make the slab a described image; leave it out where the
 * slab is decoration next to words that already say what it is.
 */
interface GradedSlabProps {
  card: CardExample;
  grade: GradedExample["grade"];
  gradeLabel: GradedExample["gradeLabel"];
  /** The colour of the label's border. A colour token, for example "var(--color-berry)". */
  tint?: string;
  /** What a screen reader hears. Leave it out to hide the slab from screen readers. */
  label?: string;
  /** Load the photo straight away (only for a slab near the top of a page). */
  priority?: boolean;
  className?: string;
}

export function GradedSlab({ card, grade, gradeLabel, tint, label, priority, className }: GradedSlabProps) {
  return (
    <div
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={cn(styles.slab, className)}
      style={tint ? ({ "--slab-tint": tint } as CSSProperties) : undefined}
    >
      <div className={styles.label}>
        <p className={styles.title}>
          <span>Graded case</span>
          <span className={styles.example}>Example</span>
        </p>
        <p className={styles.lines}>
          <span>
            {card.year} {card.setName}
          </span>
          <span>{card.name}</span>
          <span>#{card.number}</span>
        </p>
        <p className={styles.grade}>
          <span className={styles.gradeWord}>{gradeLabel}</span>
          <span className={styles.gradeNumber}>{grade}</span>
        </p>
        <span className={styles.barcode} />
      </div>

      <div className={styles.window}>
        <div className={styles.card}>
          <Image
            src={card.src}
            alt=""
            width={card.width}
            height={card.height}
            sizes={CARD_IMAGE_SIZES}
            loading={priority ? "eager" : "lazy"}
          />
        </div>
      </div>

      <span className={styles.glare} />
    </div>
  );
}
