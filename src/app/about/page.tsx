import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ChatCircleDotsIcon,
  HandCoinsIcon,
  HandshakeIcon,
  LockKeyIcon,
  ProhibitIcon,
  StorefrontIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { ContentSection, RelatedPages, TrademarkNotice, type RelatedLink } from "@/components/content/content-page";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { ButtonLink, type ButtonTone } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import {
  aboutActivities,
  aboutPromises,
  ownerStory,
  sellingSteps,
  type AboutActivity,
  type AboutPromise,
} from "@/content/about";
import { allCardExamples } from "@/data/card-examples";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { glassClass } from "@/components/ui/glass";
import { cn } from "@/lib/utils";
import { AboutCredits } from "./_parts/about-credits";
import { AboutFacts } from "./_parts/about-facts";
import { AboutHero } from "./_parts/about-hero";
import { AboutSayHello } from "./_parts/about-say-hello";

export const metadata: Metadata = pageMetadata({
  title: "About PokeCap: Ottawa Pokémon card buyer and vendor",
  absoluteTitle: true,
  description:
    "PokeCap is an Ottawa-based Pokémon card buyer and vendor. We buy cards and collections, and sell in person at card shows and local meetups.",
  path: "/about",
});

const related: readonly RelatedLink[] = [
  { href: "/sell", label: "Sell us your cards", detail: "Tell us what you have and we will reply by email." },
  { href: "/schedule", label: "Vending schedule", detail: "The shows and markets where we have a table next." },
  { href: "/buy", label: "Buy from us", detail: "How to buy cards from us in person in Ottawa." },
];

/**
 * The real card photos sit below the fold, so their script (tilt, foil,
 * lightbox) is split into its own chunk. The cards are still drawn on the
 * server, so nothing shifts while it loads.
 */
const CardShowcase = dynamic(() => import("@/components/motion/card-showcase").then((mod) => mod.CardShowcase));

const activityStyle: Record<AboutActivity["id"], { Icon: Icon; tone: ButtonTone; surface: string; tilt: string }> = {
  buying: { Icon: HandCoinsIcon, tone: "caramel", surface: "sticker-cocoa", tilt: "md:-rotate-1" },
  vending: { Icon: StorefrontIcon, tone: "lagoon", surface: "", tilt: "md:rotate-1 md:mt-6" },
};

const promiseIcons: Record<AboutPromise["id"], Icon> = {
  answer: ChatCircleDotsIcon,
  "no-obligation": HandshakeIcon,
  "no-payments": ProhibitIcon,
  details: LockKeyIcon,
};

export default function AboutPage() {
  return (
    <>
      <AboutHero
        title={`About ${siteConfig.name}`}
        lede={`${siteConfig.name} is based in ${siteConfig.location.city}. We buy Pokémon cards and collections, and sell in person at card shows and at meetups in ${siteConfig.inPerson.meetupArea}. We deal with collectors in ${siteConfig.serviceArea}.`}
        breadcrumbs={<Breadcrumbs trail={[{ label: "About", path: "/about" }]} />}
      />

      <div className="shell flex flex-col gap-16 pt-14 sm:gap-20 sm:pt-20">
        <ContentSection id="what-we-do" title="What we do" measure={false}>
          <ul className="glass-stage glass-stage-warm grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
            {aboutActivities.map((activity) => {
              const { Icon: ActivityIcon, tone, surface, tilt } = activityStyle[activity.id];
              return (
                <li
                  key={activity.id}
                  className={cn("flex flex-col items-start p-6 sm:p-7", glassClass("panel"), surface, tilt)}
                >
                  <ActivityIcon aria-hidden="true" weight="duotone" className="size-11 text-teal-deep" />
                  <h3 className="display-sm mt-3">{activity.title}</h3>
                  <p className="mt-2 mb-6 text-ink-soft">{activity.body}</p>
                  <ButtonLink href={activity.link.href} tone={tone} className="mt-auto">
                    {activity.link.label}
                  </ButtonLink>
                </li>
              );
            })}
          </ul>
          <div className="mt-4">
            <AboutFacts />
          </div>
          <p className="prose-measure">
            This website is not a shop. Nothing is listed, priced or paid for here. If you would like to buy cards from
            us, come and see us at a show or arrange a meetup: read{" "}
            <Link href="/buy" className="link">
              how buying from us works
            </Link>
            .
          </p>
        </ContentSection>

        <ContentSection id="cards-we-like" title="Cards we like to see" measure={false}>
          <p className="prose-measure">
            A few real cards of the kind we are always glad to be shown, from modern special art and old promos to
            vintage Gold Stars, and Japanese and Chinese prints too. They are examples, not stock: nothing here is for
            sale. Pick one to see it larger.
          </p>
          {/* Laid out like a page in a binder: the one place on this page where the cards are the show. */}
          <div className="sticker sticker-flat bg-foam px-3 py-6 sm:px-6 sm:py-8">
            <CardShowcase cards={allCardExamples} layout="grid" label="Examples of cards we like to buy" />
          </div>
        </ContentSection>

        <ContentSection id="how-it-works" title="How selling to us works" measure={false}>
          {/* role="list" keeps the list announced as a list in Safari once the default numbers are styled away. */}
          <ol role="list" className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
            {sellingSteps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full border-[length:var(--outline-width)] border-pine bg-aqua font-display text-xl font-bold"
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="display-sm">
                    <span className="visually-hidden">Step {index + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="mt-1 text-ink-soft">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="prose-measure">
            You can do all of this by email after sending the form, or face to face at our table. The{" "}
            <Link href="/condition-guide" className="link">
              condition guide
            </Link>{" "}
            helps you describe your cards, and the{" "}
            <Link href="/faq" className="link">
              questions page
            </Link>{" "}
            covers offers, payment and photos.
          </p>
          <p>
            <ButtonLink href="/sell" tone="caramel">
              Sell us your cards
            </ButtonLink>
          </p>
        </ContentSection>

        {/* The owner's own story: fill in ownerStory in src/content/about.ts (marked TODO(owner) there). Left out until then. */}
        {ownerStory ? (
          <ContentSection id="our-story" title={ownerStory.heading}>
            {ownerStory.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </ContentSection>
        ) : null}

        <ContentSection id="what-to-expect" title="What you can expect from us" measure={false}>
          <ul className="grid grid-cols-1 gap-x-8 gap-y-7 md:grid-cols-2">
            {aboutPromises.map((promise) => {
              const PromiseIcon = promiseIcons[promise.id];
              return (
                <li key={promise.id} className="flex gap-4">
                  <PromiseIcon aria-hidden="true" weight="duotone" className="mt-0.5 size-9 shrink-0 text-teal-deep" />
                  <div className="min-w-0">
                    <h3 className="display-sm">{promise.title}</h3>
                    <p className="mt-1 text-ink-soft">{promise.body}</p>
                    {promise.link ? (
                      <p>
                        <Link href={promise.link.href} className="link inline-flex min-h-11 items-center">
                          {promise.link.label}
                        </Link>
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </ContentSection>

        <ContentSection id="independent" title="Independent, and not official">
          <p>
            {siteConfig.name} is run independently. It is not an official outlet of the companies that make the cards,
            and it has no connection to them.
          </p>
          <TrademarkNotice />
        </ContentSection>
      </div>

      <div className="mt-20 sm:mt-28">
        <AboutSayHello />
      </div>

      <div className="shell pt-16 pb-6 sm:pt-20">
        <AboutCredits />
        <RelatedPages links={related} />
      </div>
    </>
  );
}
