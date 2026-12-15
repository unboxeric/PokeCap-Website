import Link from "next/link";
import { ChatCircleDotsIcon, HandshakeIcon, MapTrifoldIcon } from "@phosphor-icons/react/dist/ssr";
import type { ComponentType } from "react";
import { siteConfig } from "@/config/site";
import { BottleCap, type CapTone } from "./bottle-cap";
import { buildGoodToKnow, type GoodToKnowId } from "./good-to-know-points";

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
 */
export function GoodToKnow() {
  const points = buildGoodToKnow(siteConfig);

  return (
    <section aria-labelledby="know-heading" className="shell pt-20 sm:pt-28">
      <div className="sticker grid gap-x-12 gap-y-9 p-6 sm:p-9 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] lg:p-12">
        <div>
          <h2 id="know-heading" className="display-lg">
            Good to know
          </h2>
          <p className="mt-4 max-w-[44ch] text-ink-soft">
            {siteConfig.name} buys Pokémon cards and collections, and sets up a table at card shows and markets.
          </p>
          <p className="mt-2">
            <Link href="/about" className="link inline-flex min-h-11 items-center">
              About {siteConfig.name}
            </Link>
          </p>
        </div>

        <ul role="list" className="grid gap-x-9 gap-y-9 md:grid-cols-3">
          {points.map((point) => {
            const { Icon, tone } = marks[point.id];
            return (
              <li key={point.id} className="flex items-start gap-4 md:flex-col md:gap-0">
                <BottleCap tone={tone} cocoa={tone === "caramel"} className="mt-0.5 w-16 md:mt-0 md:w-[4.5rem]">
                  <Icon weight="duotone" className="size-7 text-ink md:size-8" />
                </BottleCap>
                <div className="min-w-0 md:mt-4">
                  <h3 className="display-sm">{point.title}</h3>
                  <p className="mt-1.5 text-[1rem] leading-relaxed text-ink-soft">{point.body}</p>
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
      </div>
    </section>
  );
}
