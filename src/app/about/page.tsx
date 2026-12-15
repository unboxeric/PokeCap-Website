import type { Metadata } from "next";
import Link from "next/link";
import {
  CreditCardIcon,
  MagnifyingGlassIcon,
  PackageIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { CardArt } from "@/components/cards/card-art";
import { HoloCard } from "@/components/cards/holo-card";
import { ContentPage, ContentSection, TrademarkNotice, type RelatedLink } from "@/components/content/content-page";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { aboutCategories, handlingPoints, ownerStory, type AboutCategory, type HandlingPoint } from "@/content/about";

export const metadata: Metadata = {
  title: "About us",
  description: `${siteConfig.name} is an independent online shop for Pokémon cards: singles, sealed product and graded slabs. See what we sell and how we look after every card.`,
  alternates: { canonical: "/about" },
};

const related: readonly RelatedLink[] = [
  { href: "/condition-guide", label: "Condition guide", detail: "What each condition grade means, with pictures." },
  { href: "/shipping-returns", label: "Shipping and returns", detail: "Delivery costs, times and how returns work." },
  { href: "/faq", label: "Questions", detail: "Quick answers about ordering, shipping and selling." },
];

const handlingIcons: Record<HandlingPoint["id"], Icon> = {
  graded: MagnifyingGlassIcon,
  packed: ShieldCheckIcon,
  tracked: PackageIcon,
  paid: CreditCardIcon,
};

const socialLabels: Record<keyof typeof siteConfig.social, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  whatnot: "Whatnot",
};

function categoryArt(item: AboutCategory) {
  return {
    name: item.label,
    category: item.category,
    element: item.element,
    setName: null,
    cardNumber: null,
    // Only the slab illustration uses these two; they fill in its label.
    gradingCompany: item.category === "graded" ? "Grade" : null,
    grade: item.category === "graded" ? 10 : null,
  };
}

/** Three of the shop's illustrated cards, fanned out. Decoration only. */
function CardFan() {
  const [singles, sealed, graded] = aboutCategories;
  return (
    <div aria-hidden="true" className="relative mx-auto h-56 w-72 shrink-0 sm:h-64 sm:w-80 lg:mr-6">
      <CardArt product={categoryArt(sealed)} className="absolute top-6 left-2 w-32 -rotate-12 shadow-float sm:w-36" />
      <CardArt product={categoryArt(graded)} className="absolute top-6 right-2 w-32 rotate-12 shadow-float sm:w-36" />
      <HoloCard idle tilt={0.8} className="absolute top-0 left-1/2 -ml-[4.25rem] w-[8.5rem] shadow-float sm:-ml-[4.75rem] sm:w-[9.5rem]">
        <CardArt product={categoryArt(singles)} />
      </HoloCard>
    </div>
  );
}

export default function AboutPage() {
  const socials = (Object.keys(siteConfig.social) as (keyof typeof siteConfig.social)[]).filter(
    (key) => siteConfig.social[key],
  );

  return (
    <ContentPage
      title={`About ${siteConfig.name}`}
      lede={`${siteConfig.name} is an independent online shop for Pokémon cards. We sell singles, sealed product and graded slabs, and we buy collections too.`}
      art={<CardFan />}
      related={related}
    >
      <ContentSection id="what-we-sell" title="What we sell" measure={false}>
        <p className="prose-measure">
          The shop is organised into four groups. Every listing shows its price in {siteConfig.commerce.currency} and
          whether it is in stock.
        </p>
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
          {aboutCategories.map((item) => (
            <li key={item.category} className="relative flex flex-col">
              <div className="sleeve rounded-[1.4rem] border-2 border-pine/25 bg-white/55 p-3 sm:p-4">
                <CardArt product={categoryArt(item)} />
              </div>
              <h3 className="display-sm mt-3 px-1">
                {/* The link's ::after covers the tile, so the picture is part of the same target. */}
                <Link
                  href={item.href}
                  className="decoration-lagoon after:absolute after:inset-0 after:rounded-[1.4rem] hover:underline focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-ink"
                >
                  {item.label}
                </Link>
              </h3>
              <p className="mt-1 px-1 text-[0.95rem] text-ink-soft">{item.blurb}</p>
            </li>
          ))}
        </ul>
      </ContentSection>

      <ContentSection id="how-we-handle-cards" title="How we handle your cards" measure={false}>
        <p className="prose-measure">
          Buying a card online only works if it arrives the way it was described. Here is what happens between a card
          being listed and it reaching you.
        </p>
        <ul className="mt-2 grid grid-cols-1 gap-5 md:grid-cols-2">
          {handlingPoints.map((point) => {
            const PointIcon = handlingIcons[point.id];
            return (
              <li key={point.id} className="sticker flex gap-4 p-5">
                <PointIcon aria-hidden="true" weight="duotone" className="mt-0.5 size-9 shrink-0 text-teal-deep" />
                <div className="min-w-0">
                  <h3 className="display-sm">{point.title}</h3>
                  <p className="mt-2 text-ink-soft">{point.body}</p>
                  {point.link ? (
                    <p className="mt-2">
                      <Link href={point.link.href} className="link inline-flex min-h-11 items-center">
                        {point.link.label}
                      </Link>
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </ContentSection>

      {ownerStory ? (
        <ContentSection id="our-story" title={ownerStory.heading}>
          {ownerStory.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </ContentSection>
      ) : null}

      <section
        id="selling"
        aria-labelledby="selling-heading"
        className="sticker sticker-cocoa flex scroll-mt-28 flex-col items-start gap-4 bg-cream p-6 sm:p-8 md:flex-row md:items-center md:justify-between md:gap-8"
      >
        <div className="prose-measure">
          <h2 id="selling-heading" className="display-md">
            We buy cards too
          </h2>
          <p className="mt-3">
            Clearing out a binder, or parting with one special card? Tell us what you have. If it is a fit for the shop,
            we email you an offer and you decide what happens next.
          </p>
        </div>
        <ButtonLink href="/sell" tone="caramel" size="lg" className="shrink-0">
          Sell your cards
        </ButtonLink>
      </section>

      <ContentSection id="independent" title="An independent shop">
        <p>
          {siteConfig.name} is run independently. It is not an official outlet of the companies that make the cards,
          and it has no connection to them.
        </p>
        <TrademarkNotice />
      </ContentSection>

      <ContentSection id="say-hello" title="Say hello">
        <p>
          Questions about a card, an order or the shop itself are always welcome. Email{" "}
          <a className="link [overflow-wrap:anywhere]" href={`mailto:${siteConfig.contact.email}`}>
            {siteConfig.contact.email}
          </a>{" "}
          or use the{" "}
          <Link href="/contact" className="link">
            contact form
          </Link>
          . We reply {siteConfig.contact.responseTime}.
        </p>
        {socials.length > 0 ? (
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {socials.map((key) => (
              <li key={key}>
                <a
                  className="link inline-flex min-h-11 items-center"
                  href={siteConfig.social[key]}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {socialLabels[key]}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </ContentSection>
    </ContentPage>
  );
}
