import type { CSSProperties } from "react";
import Link from "next/link";
import { CardArt } from "@/components/cards/card-art";
import { HoloCard } from "@/components/cards/holo-card";
import { ProductVisual } from "@/components/cards/product-visual";
import { gradeDescription, setLine } from "@/lib/catalog/describe";
import type { Product } from "@/lib/catalog/types";
import { cn, formatMoney } from "@/lib/utils";
import { FAN_MAX_CARDS, centreOut, fanSlots, type FanSlot } from "./fan-layout";
import styles from "./card-fan.module.css";

function slotStyle(slot: FanSlot): CSSProperties {
  return {
    "--fan-x": `${slot.x}%`,
    "--fan-y": `${slot.y}%`,
    "--fan-rotate": `${slot.rotate}deg`,
    "--deal-delay": `${slot.delay}s`,
    zIndex: slot.layer,
  } as CSSProperties;
}

/** What a screen reader hears for a card: "Charizard ex, Obsidian Flames #223/197, Near Mint, $84.00". */
function spokenLabel(product: Product) {
  return [
    product.name,
    setLine(product),
    gradeDescription(product),
    formatMoney(product.priceCents, product.currency),
  ]
    .filter(Boolean)
    .join(", ");
}

/** Stand-in art for an empty catalogue, so the hero never has a hole in it. Not real listings. */
const placeholders = [
  { name: "Singles", category: "singles", element: "water" },
  { name: "Graded slabs", category: "graded", element: "lightning" },
  { name: "Sealed product", category: "sealed", element: "grass" },
] as const;

/**
 * A fanned hand of featured cards. Each one is a link to its listing.
 * Singles and slabs get the holographic foil; sealed product stays matte.
 */
export function CardFan({ products, className }: { products: Product[]; className?: string }) {
  const hand = centreOut(products.slice(0, FAN_MAX_CARDS));

  if (hand.length === 0) {
    const slots = fanSlots(placeholders.length);
    return (
      <ul className={cn(styles.fan, className)} aria-hidden="true">
        {placeholders.map((placeholder, index) => (
          <li key={placeholder.category} className={styles.slot} style={slotStyle(slots[index])}>
            <CardArt
              className={styles.face}
              product={{ ...placeholder, setName: null, cardNumber: null, gradingCompany: null, grade: null }}
            />
          </li>
        ))}
      </ul>
    );
  }

  const slots = fanSlots(hand.length);
  return (
    <ul className={cn(styles.fan, className)} aria-label="Featured cards">
      {hand.map((product, index) => {
        const foil = product.category === "singles" || product.category === "graded";
        const visual = (
          <ProductVisual product={product} sizes="(min-width: 1024px) 16vw, 32vw" priority className={styles.face} />
        );
        return (
          <li key={product.id} className={styles.slot} style={slotStyle(slots[index])}>
            <Link href={`/shop/${product.slug}`} className={styles.lift}>
              <span className="visually-hidden">{spokenLabel(product)}</span>
              {/* Hidden from screen readers: the line above already says all of it. */}
              <div aria-hidden="true">
                <span className={cn("price-tag", styles.tag)} data-corner={slots[index].openCorner}>{formatMoney(product.priceCents, product.currency)}</span>
                {foil ? <HoloCard>{visual}</HoloCard> : visual}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
