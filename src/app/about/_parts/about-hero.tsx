import type { ReactNode } from "react";
import { MapPinIcon } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/logo";
import { PuffText } from "@/components/brand/puff-text";
import { MediaImage } from "@/components/motion/media-image";
import { Parallax } from "@/components/motion/parallax";
import { SquiggleRule } from "@/components/motion/squiggle-rule";
import { Glass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import { pagePhotos } from "@/data/media";

/**
 * The top of /about: a warm nature photo across the whole width, our logo
 * large and glossy on a Liquid Glass badge, and the title on a solid paper
 * sticker (so the text never sits straight on the photo).
 *
 * No cards here on purpose: this page is about the people, not the stock.
 * The photo is scenery only (not our table or an event), so it is hidden
 * from screen readers; its credit is on /credits.
 */

/** Which photo from src/data/media.ts the hero uses. No other page uses this one. */
export const ABOUT_HERO_PHOTO = pagePhotos.about;

/**
 * How wide a file the browser fetches. On a phone the hero is taller than it
 * is wide, so the landscape photo is drawn two to three screens wide and
 * cropped. Asking for one and a half screens' worth gets a phone with a sharp
 * (3x) screen the 1920-pixel file instead of the 2560 one: about a third
 * smaller, so it shows sooner. The photo is a touch softer, but it sits behind
 * the sticker and the shading.
 */
const HERO_SIZES = "(max-width: 1023px) 150vw, 100vw";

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
          <MediaImage photo={ABOUT_HERO_PHOTO} fill sizes={HERO_SIZES} decorative priority position="50% 60%" />
        </Parallax>
        {/* Morning light from the top corner, and a soft shade along the bottom so the sticker's edge reads cleanly. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(60%_55%_at_85%_0%,color-mix(in_oklab,var(--color-butter)_55%,transparent),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-ink/40 to-transparent"
        />
      </div>

      <div className="shell grid min-h-[clamp(36rem,86svh,52rem)] grid-cols-1 content-end items-end gap-y-6 pt-10 pb-10 sm:pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-x-12">
        <div className="sticker page-title relative max-w-2xl min-w-0 p-6 sm:p-8">
          {breadcrumbs}
          <PuffText as="h1" text={title} animate className="display-lg mt-1" />
          <SquiggleRule className="mt-4" />
          <p className="lede mt-5">{lede}</p>
        </div>

        {/* The hero badge: the one big Liquid Glass piece on the page. On phones it sits above the title. */}
        <Glass
          variant="panel"
          strong
          className="order-first flex flex-col items-center gap-5 justify-self-center px-6 pt-8 pb-6 sm:px-10 lg:order-none lg:mb-10 lg:justify-self-end"
        >
          {/* Eager, not priority: the hero photo is the page's largest paint and should be fetched first. */}
          <Logo width={360} eager className="block w-full max-w-[19rem] sm:max-w-[22rem] [&>img]:w-full" />
          <p className="mt-3 flex items-center gap-2 font-display text-lg font-semibold">
            <MapPinIcon aria-hidden="true" weight="duotone" className="size-6 shrink-0 text-teal-deep" />
            {siteConfig.location.city}, {siteConfig.location.region}
          </p>
        </Glass>
      </div>
    </header>
  );
}
