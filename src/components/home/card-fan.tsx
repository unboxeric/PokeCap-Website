import Image from "next/image";
import type { CSSProperties } from "react";
import { CARD_IMAGE_SIZES } from "@/components/cards/card-art";
import { HoloCard } from "@/components/cards/holo-card";
import type { CardExample } from "@/data/card-examples";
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
 * A fanned hand of real card photos (src/data/card-examples.ts) with
 * holographic foil, dealt in once when the page opens.
 *
 * It is decoration: the cards are examples of the kind of thing PokeCap
 * buys, not a stock list. They are not links, carry no prices, and the whole
 * hand is hidden from screen readers (the "Cards we love to see" section
 * further down names them properly).
 *
 * The first card in the list lands in the middle, on top. It is the one most
 * likely to be the largest thing on screen, so only it loads straight away
 * with high priority; the rest load lazily.
 */
export function CardFan({ cards, className }: { cards: readonly CardExample[]; className?: string }) {
  const front = cards[0];
  const hand = centreOut(cards.slice(0, FAN_MAX_CARDS));
  const slots = fanSlots(hand.length);

  return (
    <div aria-hidden="true" className={cn(styles.fan, className)}>
      {hand.map((card, index) => {
        const isFront = card === front;
        return (
          <div key={card.id} className={styles.slot} style={slotStyle(slots[index])}>
            <div className={styles.lift}>
              <HoloCard>
                <Image
                  src={card.src}
                  alt=""
                  width={card.width}
                  height={card.height}
                  sizes={CARD_IMAGE_SIZES}
                  loading={isFront ? "eager" : "lazy"}
                  fetchPriority={isFront ? "high" : "auto"}
                  className={cn("aspect-[63/88] h-auto w-full object-cover", styles.face)}
                />
              </HoloCard>
            </div>
          </div>
        );
      })}
    </div>
  );
}
