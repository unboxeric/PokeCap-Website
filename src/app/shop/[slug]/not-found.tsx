import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Listing not found",
  robots: { index: false, follow: true },
};

/** Shown for a product address that matches no listing: a mistyped link, or a listing that has been taken down. */
export default function ProductNotFound() {
  return (
    <div className="shell py-16 sm:py-24">
      <div className="sticker mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center">
        {/* Three empty card sleeves: decoration only. */}
        <div aria-hidden="true" className="relative mb-6 h-32 w-40">
          {[-14, 0, 14].map((tilt) => (
            <div
              key={tilt}
              className="absolute top-2 left-1/2 aspect-[63/88] w-[4.5rem] origin-bottom rounded-[0.5rem] border-[2.5px] border-dashed border-pine/45 bg-white/60"
              style={{ transform: `translateX(-50%) rotate(${tilt}deg) translateX(${tilt * 1.6}px)` }}
            />
          ))}
        </div>
        <h1 className="display-md">We could not find that listing</h1>
        <p className="mt-3 max-w-[40ch] text-ink-soft">
          It may have sold and been taken down, or the link may have a typo. Everything we have right now is in the
          shop.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/shop" tone="lagoon">
            Browse the shop
          </ButtonLink>
          <ButtonLink href="/contact" tone="paper">
            Ask us about a card
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
