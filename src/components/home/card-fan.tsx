import Image from "next/image";
import type { CSSProperties } from "react";
import { CARD_IMAGE_SIZES } from "@/components/cards/card-art";
import { HoloCard } from "@/components/cards/holo-card";
import type { CardExample } from "@/data/card-examples";
import { cn } from "@/lib/utils";
import { FAN_MAX_CARDS, centreOut, fanSlots, type FanSlot } from "./fan-layout";
import styles from "./card-fan.module.css";

function slotStyle(slot: FanSlot, offset: number): CSSProperties {
  return {
    "--fan-x": `${slot.x}%`,
    // How far this card is from the middle of the hand (-2 to 2): how much it moves when the hand fans wider.
    "--fan-offset": offset,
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
 * As the page scrolls, the hand fans a little wider: HeroDepth
 * (src/components/motion/home-hero-depth.tsx) sets `--spread` on a parent.
 *
 * Every card in the hand loads straight away, not lazily: the hand is on the
 * first screen, and a turned card at the side covers a bigger box than the
 * straight one in the middle, so on a wide screen a side card can be the
 * largest thing painted. The first card in the list lands in the middle, on
 * top, and is fetched first (high priority); the others follow at normal
 * priority. That is at most FAN_MAX_CARDS small photos.
 */
export function CardFan({ cards, className }: { cards: readonly CardExample[]; className?: string }) {
  const front = cards[0];
  const hand = centreOut(cards.slice(0, FAN_MAX_CARDS));
  const slots = fanSlots(hand.length);
  const middle = (hand.length - 1) / 2;

  return (
    <div aria-hidden="true" className={cn(styles.fan, className)}>
      {hand.map((card, index) => {
        const isFront = card === front;
        return (
          <div key={card.id} className={styles.slot} style={slotStyle(slots[index], index - middle)}>
            <div className={styles.spread}>
              <div className={styles.lift}>
                <HoloCard>
                  <Image
                    src={card.src}
                    alt=""
                    width={card.width}
                    height={card.height}
                    sizes={CARD_IMAGE_SIZES}
                    loading="eager"
                    fetchPriority={isFront ? "high" : "auto"}
                    className={cn("aspect-[63/88] h-auto w-full object-cover", styles.face)}
                  />
                </HoloCard>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
