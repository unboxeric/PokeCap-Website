import Link from "next/link";
import { ChatCircleDotsIcon, HandshakeIcon, MapTrifoldIcon } from "@phosphor-icons/react/dist/ssr";
import type { ComponentType } from "react";
import { ScrollSpin, ScrollTilt } from "@/components/motion/home-scroll";
import { Glass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import { BottleCap, type CapTone } from "./bottle-cap";
import { buildGoodToKnow, type GoodToKnowId } from "./good-to-know-points";
import pane from "./glass-pane.module.css";

const marks: Record<GoodToKnowId, { Icon: ComponentType<{ className?: string; weight?: "duotone" }>; tone: CapTone }> =
  {
    replies: { Icon: ChatCircleDotsIcon, tone: "aqua" },
    area: { Icon: MapTrifoldIcon, tone: "butter" },
    payment: { Icon: HandshakeIcon, tone: "caramel" },
  };

/**
 * A few plain facts, and a short word about who PokeCap is. The facts come
 * from buildGoodToKnow() in good-to-know-points.ts, which only says what
 * src/config/site.ts backs up.
 *
 * The panel is Liquid Glass over the colour drifting behind this chapter. It
 * rises and levels out as it scrolls up, and each bottle cap gives
 * a slow twist as it crosses the screen, a different amount each (transform
 * only; still under reduced motion).
 */

/** How far each cap turns while it crosses the screen, in degrees. */
const twists = [140, -110, 170] as const;
export function GoodToKnow() {
  const points = buildGoodToKnow(siteConfig);

  return (
    <section aria-labelledby="know-heading" className="shell pt-20 sm:pt-28">
      <ScrollTilt from={{ y: 70, rotateX: 12 }}>
        <Glass
          className={`${pane.pane} grid gap-x-12 gap-y-9 p-6 sm:p-9 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] lg:p-12`}
        >
          <div>
            <h2 id="know-heading" className="display-lg">
              Good to know
            </h2>
            <p className="mt-4 max-w-[44ch] text-ink">
              {siteConfig.name} buys Pokémon cards and collections, and sets up a table at card shows and markets.
            </p>
            <p className="mt-2">
              <Link href="/about" className="link inline-flex min-h-11 items-center">
                About {siteConfig.name}
              </Link>
            </p>
          </div>

          <ul role="list" className="grid gap-x-9 gap-y-9 md:grid-cols-3">
            {points.map((point, index) => {
              const { Icon, tone } = marks[point.id];
              return (
                // Phone: cap beside the title, words underneath at full width. Wider: words beside the cap.
                // From tablet up: cap on top.
                <li
                  key={point.id}
                  className="group grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 min-[30rem]:items-start min-[30rem]:gap-y-1 md:block"
                >
                  {/* The cap gives a little twist when the pointer is over its point, or its link has focus. */}
                  <ScrollSpin turn={twists[index % twists.length]} className="w-fit min-[30rem]:row-span-2">
                    <BottleCap
                      tone={tone}
                      cocoa={tone === "caramel"}
                      className="w-16 transition-[rotate] duration-500 ease-[var(--ease-pop)] motion-safe:group-focus-within:rotate-[24deg] motion-safe:group-hover:rotate-[24deg] md:w-[4.5rem]"
                    >
                      <Icon weight="duotone" className="size-7 text-ink md:size-8" />
                    </BottleCap>
                  </ScrollSpin>
                  <h3 className="display-sm min-[30rem]:mt-1 md:mt-4">{point.title}</h3>
                  <div className="col-span-2 min-w-0 min-[30rem]:col-span-1 min-[30rem]:col-start-2 md:mt-1.5">
                    <p className="text-[1rem] leading-relaxed text-ink">{point.body}</p>
                    <p className="mt-1">
                      <Link href={point.link.href} className="link inline-flex min-h-11 items-center">
                        {point.link.label}
                      </Link>
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Glass>
      </ScrollTilt>
    </section>
  );
}
