import type { ReactNode } from "react";
import { CardArt } from "@/components/cards/card-art";
import { HoloCard } from "@/components/cards/holo-card";
import { PuffText } from "@/components/brand/puff-text";
import { MediaImage } from "@/components/motion/media-image";
import { Parallax } from "@/components/motion/parallax";
import { SquiggleRule } from "@/components/motion/squiggle-rule";
import type { CardArtData } from "@/lib/cards/types";

/**
 * The top of /about: a 4K nature photo across the whole width, the title on a
 * solid paper sticker (so the text never sits straight on the photo), and a
 * small fan of drawn cards stuck on the photo beside it.
 *
 * The photo is scenery only. It is not PokeCap's table, stock or an event, so
 * it is hidden from screen readers and never captioned as such; its credit is
 * in the "Photo credits" section further down.
 */

/** Which photo from src/data/media.ts the hero uses. Any id from that list works. */
export const ABOUT_HERO_PHOTO = "fern-stream";

/**
 * How wide the photo is drawn. On a phone the hero is taller than it is wide,
 * so the landscape photo is cropped from a box about twice the screen's width;
 * asking for "100vw" there would fetch a file half the size needed and look soft.
 */
const HERO_SIZES = "(max-width: 1023px) 200vw, 100vw";

/** Drawn for decoration only: the kinds of thing people bring us. Nothing here is for sale. */
const fanCards = {
  left: { name: "Sealed box", category: "sealed", element: "water" },
  centre: { name: "Single card", category: "singles", element: "lightning" },
  right: { name: "Graded card", category: "graded", element: "fire", gradingCompany: "Grade", grade: 9 },
} as const satisfies Record<string, CardArtData>;

function CardFan() {
  return (
    <div aria-hidden="true" className="relative mx-auto h-48 w-64 shrink-0 sm:h-64 sm:w-80">
      <CardArt product={fanCards.left} className="absolute top-6 left-2 w-28 -rotate-12 shadow-float sm:w-36" />
      <CardArt product={fanCards.right} className="absolute top-6 right-2 w-28 rotate-12 shadow-float sm:w-36" />
      <HoloCard
        idle
        tilt={0.8}
        className="absolute top-0 left-1/2 -ml-[3.75rem] w-[7.5rem] shadow-float sm:-ml-[4.75rem] sm:w-[9.5rem]"
      >
        <CardArt product={fanCards.centre} />
      </HoloCard>
    </div>
  );
}

interface AboutHeroProps {
  title: string;
  lede: ReactNode;
  breadcrumbs: ReactNode;
}

export function AboutHero({ title, lede, breadcrumbs }: AboutHeroProps) {
  return (
    // overflow-clip, not overflow-hidden, so sticky elements further down keep working.
    <header className="relative isolate overflow-clip border-b-[length:var(--outline-width)] border-pine">
      <div className="absolute inset-0 -z-10">
        <Parallax cover shift={40}>
          <MediaImage photo={ABOUT_HERO_PHOTO} fill sizes={HERO_SIZES} decorative priority position="50% 35%" />
        </Parallax>
        {/* A light wash along the bottom so the sticker's edge reads cleanly on busy leaves. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-ink/35 to-transparent"
        />
      </div>

      <div className="shell grid min-h-[clamp(34rem,82svh,50rem)] grid-cols-1 content-end items-end gap-y-6 pt-10 pb-10 sm:pb-14 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-12">
        <div className="sticker page-title relative max-w-2xl min-w-0 p-6 sm:p-8 lg:order-1">
          {breadcrumbs}
          <PuffText as="h1" text={title} animate className="display-lg mt-1" />
          <SquiggleRule className="mt-4" />
          <p className="lede mt-5">{lede}</p>
        </div>
        {/* On phones the fan sits on the photo above the title; on wide screens, beside it. */}
        <div className="order-first lg:order-2 lg:mb-6">
          <CardFan />
        </div>
      </div>
    </header>
  );
}
