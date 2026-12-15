import type { Metadata } from "next";
import Link from "next/link";
import { PuffText } from "@/components/brand/puff-text";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Page not found",
  description: `That page is not on ${siteConfig.name}. Head back to the shop, or tell us what you were looking for.`,
};

/** Other ways back in, for people who were not looking for the shop front. */
const otherPlaces = [
  { href: "/shop?category=singles", label: "Singles" },
  { href: "/shop?category=sealed", label: "Sealed product" },
  { href: "/shop?category=graded", label: "Graded slabs" },
  { href: "/sell", label: "Sell your cards" },
  { href: "/faq", label: "Questions" },
  { href: "/contact", label: "Contact" },
] as const;

/**
 * Shown for any address that matches no page, and whenever a page calls
 * notFound(). Next.js sends this file along with every route, so it stays a
 * plain Server Component with links only.
 */
export default function NotFound() {
  return (
    <div className="shell py-14 sm:py-20">
      <div className="sticker mx-auto flex max-w-2xl flex-col items-center px-6 py-12 text-center sm:px-10">
        {/* An empty binder pocket where the page should have been: decoration only. */}
        <div aria-hidden="true" className="relative mb-8 h-40 w-64">
          {[-16, 16].map((tilt) => (
            <div
              key={tilt}
              className="absolute top-3 left-1/2 aspect-[63/88] w-24 origin-bottom rounded-[0.6rem] border-[2.5px] border-dashed border-pine/45 bg-white/60"
              style={{ transform: `translateX(-50%) rotate(${tilt}deg) translateX(${tilt * 3.4}px)` }}
            />
          ))}
          <div className="absolute top-0 left-1/2 flex aspect-[63/88] w-28 -translate-x-1/2 items-center justify-center rounded-[0.7rem] border-[length:var(--outline-width)] border-pine bg-foam shadow-sticker-sm">
            <span className="puff text-5xl">
              <span className="puff-letter [--puff-fill:var(--color-caramel)]">?</span>
            </span>
          </div>
        </div>

        <p className="display-lg">
          <PuffText text="404" />
        </p>
        <h1 className="display-md mt-3">This page is not in the binder</h1>
        <p className="mt-3 max-w-[44ch] text-ink-soft">
          The link may be old or have a typo in it, or the page may have moved. Everything we have for sale is in the
          shop.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/shop" tone="lagoon" size="lg">
            Browse the shop
          </ButtonLink>
          <ButtonLink href="/" tone="paper" size="lg">
            Go to the home page
          </ButtonLink>
        </div>

        <nav aria-labelledby="not-found-places-heading" className="mt-10 w-full border-t-2 border-pine/15 pt-6">
          <h2 id="not-found-places-heading" className="display-sm">
            Or jump straight to
          </h2>
          <ul className="mt-2 flex flex-wrap justify-center gap-x-6">
            {otherPlaces.map((place) => (
              <li key={place.href}>
                <Link href={place.href} className="link inline-flex min-h-11 items-center">
                  {place.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
