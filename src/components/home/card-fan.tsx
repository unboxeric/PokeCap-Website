import type { CSSProperties } from "react";
import { CardArt } from "@/components/cards/card-art";
import { HoloCard } from "@/components/cards/holo-card";
import type { CardArtData } from "@/lib/cards/types";
import { cn } from "@/lib/utils";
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

/**
 * A fanned hand of drawn cards with holographic foil, dealt in once when the
 * page opens.
 *
 * It is decoration: the cards are illustrations of the kind of thing PokeCap
 * buys, not a stock list. They are not links, carry no prices, and the whole
 * hand is hidden from screen readers.
 */
export function CardFan({ cards, className }: { cards: readonly CardArtData[]; className?: string }) {
  const hand = centreOut(cards.slice(0, FAN_MAX_CARDS));
  const slots = fanSlots(hand.length);

  return (
    <div aria-hidden="true" className={cn(styles.fan, className)}>
      {hand.map((card, index) => (
        <div key={`${card.name}-${card.element}`} className={styles.slot} style={slotStyle(slots[index])}>
          <div className={styles.lift}>
            <HoloCard>
              <CardArt product={card} className={styles.face} />
            </HoloCard>
          </div>
        </div>
      ))}
    </div>
  );
}
