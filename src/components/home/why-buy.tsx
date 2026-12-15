import Link from "next/link";
import {
  CameraIcon,
  ChatCircleDotsIcon,
  MagnifyingGlassIcon,
  PackageIcon,
  SealCheckIcon,
  TruckIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { ComponentType } from "react";
import { CardArt } from "@/components/cards/card-art";
import { siteConfig } from "@/config/site";
import type { Product } from "@/lib/catalog/types";
import { BottleCap, type CapTone } from "./bottle-cap";
import type { Reason, ReasonIcon } from "./reasons";

const marks: Record<ReasonIcon, { Icon: ComponentType<{ className?: string; weight?: "duotone" }>; tone: CapTone }> = {
  packing: { Icon: PackageIcon, tone: "aqua" },
  condition: { Icon: MagnifyingGlassIcon, tone: "butter" },
  shipping: { Icon: TruckIcon, tone: "bluebell" },
  photos: { Icon: CameraIcon, tone: "aqua" },
  checked: { Icon: SealCheckIcon, tone: "butter" },
  replies: { Icon: ChatCircleDotsIcon, tone: "caramel" },
};

/**
 * Why buy from PokeCap. The points come from buildReasons() in reasons.ts,
 * which only says what src/config/site.ts backs up.
 */
export function WhyBuy({ reasons, sample }: { reasons: Reason[]; sample?: Product }) {
  if (reasons.length === 0) return null;
  const packed = reasons.some((reason) => reason.id === "packing");

  return (
    <section aria-labelledby="why-heading" className="shell pt-20 sm:pt-28">
      <div className="sticker grid gap-x-12 gap-y-8 p-6 sm:p-9 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] lg:p-12">
        <div className="flex flex-col gap-10">
          <h2 id="why-heading" className="display-lg">
            Why buy from {siteConfig.name}
          </h2>
          {packed ? <TopLoader sample={sample} /> : null}
        </div>

        <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
          {reasons.map((reason) => {
            const { Icon, tone } = marks[reason.id];
            return (
              <li key={reason.id} className="flex items-start gap-4">
                <BottleCap tone={tone} cocoa={tone === "caramel"} className="mt-0.5 w-16 sm:w-[4.5rem]">
                  <Icon weight="duotone" className="text-ink size-7 sm:size-8" />
                </BottleCap>
                <div className="min-w-0">
                  <h3 className="display-sm">{reason.title}</h3>
                  <p className="text-ink-soft mt-1.5 text-[1rem] leading-relaxed">{reason.body}</p>
                  {reason.link ? (
                    <p className="mt-2">
                      <Link href={reason.link.href} className="link inline-flex min-h-11 items-center">
                        {reason.link.label}
                      </Link>
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/**
 * A little drawing of how a card is packed: in a soft sleeve, inside a rigid
 * top loader. Decoration for wide screens; the words next to it say the same.
 */
function TopLoader({ sample }: { sample?: Product }) {
  const art = sample ?? {
    name: "Your card",
    category: "singles" as const,
    element: "water" as const,
    setName: null,
    cardNumber: null,
    gradingCompany: null,
    grade: null,
  };
  return (
    <div aria-hidden="true" className="mt-auto hidden pb-2 pl-3 lg:block">
      <div className="sleeve border-pine bg-foam/80 shadow-sticker w-44 -rotate-6 rounded-[0.9rem] border-[length:var(--outline-width)] px-2.5 pt-6 pb-2.5">
        {/* The open top of the holder, and the soft sleeve around the card. */}
        <div className="border-pine/50 absolute inset-x-0 top-3 border-t-2 border-dashed" />
        <div className="border-pine/40 rounded-lg border bg-white/60 p-1">
          <CardArt product={art} />
        </div>
      </div>
    </div>
  );
}
