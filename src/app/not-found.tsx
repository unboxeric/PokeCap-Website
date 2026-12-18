import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PuffText } from "@/components/brand/puff-text";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cardExamples } from "@/data/card-examples";

export const metadata: Metadata = {
  title: "Page not found",
  description: `That page is not on the ${siteConfig.name} website. Head back to the home page, or tell us what you were looking for.`,
};

/** A real card (Gengar ex, a ghost) peeks out of the binder where the page should be. Decoration only. */
const peekingCard = cardExamples.find((card) => card.id === "gengar-ex-firered-leafgreen") ?? cardExamples[0];

/** The other ways back in, for people who were not looking for the home page or the sell form. */
const otherPlaces = [
  { href: "/buy", label: "Buy from us" },
  { href: "/schedule", label: "Vending schedule" },
  { href: "/guides", label: "Guides" },
  { href: "/contact", label: "Contact" },
  { href: "/faq", label: "Questions" },
  { href: "/condition-guide", label: "Condition guide" },
] as const;

/**
 * Shown for any address that matches no page, and whenever a page calls
 * notFound(). Next.js sends this file along with every route, so it stays a
 * plain Server Component with links only.
 */
export default function NotFound() {
  return (
    <div className="shell py-14 sm:py-20">
      {/* A Liquid Glass panel over a wash of colour. */}
      <div className="glass-stage mx-auto max-w-2xl">
        <div className="sticker glass glass-panel mx-auto flex max-w-2xl flex-col items-center px-6 py-12 text-center text-ink sm:px-10">
          {/* An empty binder pocket where the page should have been: decoration only. */}
          <div aria-hidden="true" className="lost-binder relative mb-8 h-40 w-64">
            <div
              className="absolute top-3 left-1/2 aspect-[63/88] w-24 origin-bottom rounded-[0.6rem] border-[2.5px] border-dashed border-pine/45 bg-white/60"
              style={{ transform: "translateX(-50%) rotate(-16deg) translateX(-54px)" }}
            />
            {peekingCard ? (
              <div
                className="lost-peek absolute top-3 left-1/2 aspect-[63/88] w-24 origin-bottom overflow-hidden rounded-[0.6rem] border-[length:var(--outline-width)] border-pine shadow-sticker-sm"
                style={{ transform: "translateX(-50%) rotate(16deg) translateX(54px)" }}
              >
                <Image
                  src={peekingCard.src}
                  width={peekingCard.width}
                  height={peekingCard.height}
                  alt=""
                  sizes="96px"
                  className="size-full object-cover"
                />
              </div>
            ) : null}
            {/*
             * The middle card arrives face down and turns over once to show the
             * question mark (`.lost-card` in globals.css). Under reduced motion it
             * simply shows its face. Pure CSS, so this page stays script-free.
             */}
            <div className="lost-card-stage absolute top-0 left-1/2 aspect-[63/88] w-28 -translate-x-1/2">
              <div className="lost-card relative size-full">
                <div className="lost-card-face absolute inset-0 flex items-center justify-center rounded-[0.7rem] border-[length:var(--outline-width)] border-pine bg-foam shadow-sticker-sm">
                  <span className="puff text-5xl">
                    <span className="puff-letter [--puff-fill:var(--color-caramel)]">?</span>
                  </span>
                </div>
                <div className="lost-card-back card-back-face absolute inset-0 rounded-[0.7rem] border-[length:var(--outline-width)] border-pine shadow-sticker-sm" />
              </div>
            </div>
          </div>

          <p className="display-lg">
            <PuffText text="404" />
          </p>
          <h1 className="display-md mt-3">This page is not in the binder</h1>
          <p className="mt-3 max-w-[44ch] text-ink-soft">
            The link may be old or have a typo in it, or the page may have moved. Here are the quickest ways back.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/" tone="lagoon" size="lg">
              Go to the home page
            </ButtonLink>
            <ButtonLink href="/sell" tone="caramel" size="lg">
              Sell us your cards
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
    </div>
  );
}
