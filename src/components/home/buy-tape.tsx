import { CardsThreeIcon, MedalIcon, PackageIcon, SquaresFourIcon } from "@phosphor-icons/react/dist/ssr";
import type { ComponentType } from "react";
import { InfiniteSlider } from "@/components/motion/infinite-slider";
import { ScrollSpin } from "@/components/motion/home-scroll";
import { buying, type BuyingId } from "./buying";

const icons: Record<BuyingId, ComponentType<{ className?: string; weight?: "duotone"; "aria-hidden"?: "true" }>> = {
  singles: CardsThreeIcon,
  sealed: PackageIcon,
  graded: MedalIcon,
  collections: SquaresFourIcon,
};

/**
 * A strip of sticker tape under the hero that answers "what do you buy?" at
 * a glance. The list drifts sideways and can be paused with the button at its
 * end; it also stops under the mouse. Screen readers get the four items once,
 * and with reduced motion switched on it is a plain, still list.
 *
 * The tape is a little wider than the screen and tilts gently as it scrolls
 * past (ScrollSpin), like tape stuck across the page by hand. Its contents are
 * pulled back in by the same amount, so nothing ends up off screen.
 */
export function BuyTape() {
  return (
    <div className="mt-8 overflow-x-clip py-5 sm:mt-12">
      <ScrollSpin turn={-5} className="-ml-[5%] w-[110%]">
        <div className="border-y-[length:var(--outline-width)] border-pine bg-butter shadow-float">
          {/* 5% of the screen is 1/22 of the tape: this brings the contents back inside the screen. */}
          <div className="px-[calc(100%/22)]">
            <div className="shell flex items-center gap-4 py-2 motion-reduce:items-start motion-reduce:py-3">
              <p id="buy-tape-label" className="shrink-0 font-display text-[1.05rem] font-bold">
                We buy
              </p>
              <InfiniteSlider
                labelledBy="buy-tape-label"
                controlsLabel="the moving list of what we buy"
                gap={40}
                speed={36}
                className="min-w-0 flex-1"
                viewportClassName="[mask-image:linear-gradient(90deg,transparent,#000_2.5rem,#000_calc(100%-2.5rem),transparent)] motion-reduce:[mask-image:none]"
              >
                {buying.map(({ id, title }) => {
                  const Icon = icons[id];
                  return (
                    <li
                      key={id}
                      className="flex items-center gap-2 font-display text-[1.05rem] font-semibold whitespace-nowrap"
                    >
                      <Icon aria-hidden="true" weight="duotone" className="size-6 text-teal-deep" />
                      {title}
                    </li>
                  );
                })}
              </InfiniteSlider>
            </div>
          </div>
        </div>
      </ScrollSpin>
    </div>
  );
}
