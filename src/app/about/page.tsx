import type { Metadata } from "next";
import Link from "next/link";
import { HandCoinsIcon, HeartIcon, StorefrontIcon } from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { ContentSection, RelatedPages, type RelatedLink } from "@/components/content/content-page";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { ButtonLink, type ButtonTone } from "@/components/ui/button";
import { glassClass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import {
  aboutActivities,
  aboutLede,
  ownerStory,
  whoWeAre,
  whyWeDoIt,
  type AboutActivity,
} from "@/content/about";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { cn } from "@/lib/utils";
import { AboutCommunity } from "./_parts/about-community";
import { AboutFacts } from "./_parts/about-facts";
import { AboutFive } from "./_parts/about-five";
import { AboutHero } from "./_parts/about-hero";
import { AboutSayHello } from "./_parts/about-say-hello";

export const metadata: Metadata = pageMetadata({
  title: "About PokeCap: five friends who love Pokémon cards",
  absoluteTitle: true,
  description:
    "PokeCap is five friends in Ottawa who buy Pokémon cards, vend at card shows and meet collectors, for fun and for the love of the game.",
  path: "/about",
});

const related: readonly RelatedLink[] = [
  { href: "/schedule", label: "Show schedule", detail: "The shows and markets where our table is next." },
  { href: "/sell", label: "Sell us your cards", detail: "Tell us what you have and we will reply by email." },
  { href: "/buy", label: "Buy from us", detail: "How to buy cards from us in person in Ottawa." },
];

/*
 * A note on what is NOT on this page: card photos and drawn cards. The owner
 * wants /about to be about the five of us and the community, so the page uses
 * our logo, a nature photo and five bottle caps instead.
 */

const activityStyle: Record<AboutActivity["id"], { Icon: Icon; tone: ButtonTone; surface: string; tilt: string }> = {
  buying: { Icon: HandCoinsIcon, tone: "caramel", surface: "sticker-cocoa", tilt: "md:-rotate-1" },
  vending: { Icon: StorefrontIcon, tone: "lagoon", surface: "", tilt: "md:rotate-1 md:mt-6" },
};

export default function AboutPage() {
  return (
    <>
      <AboutHero
        title={`Hi, we are ${siteConfig.name}`}
        lede={aboutLede}
        breadcrumbs={<Breadcrumbs trail={[{ label: "About", path: "/about" }]} />}
      />

      <div className="shell flex flex-col gap-20 pt-16 sm:gap-28 sm:pt-24">
        <section
          id="who-we-are"
          aria-labelledby="who-we-are-heading"
          className="grid scroll-mt-28 grid-cols-1 items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]"
        >
          <div className="prose-measure">
            <h2 id="who-we-are-heading" className="display-md">
              {whoWeAre.heading}
            </h2>
            <div className="mt-4 flex flex-col gap-4">
              {whoWeAre.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>
          <AboutFive />
        </section>

        <section
          id="why-we-do-it"
          aria-labelledby="why-we-do-it-heading"
          className="sticker relative scroll-mt-28 overflow-clip bg-butter px-6 py-10 sm:px-12 sm:py-14"
        >
          {/* A big soft heart in the corner: decoration only. */}
          <HeartIcon
            aria-hidden="true"
            weight="duotone"
            className="pointer-events-none absolute -right-6 -bottom-8 hidden size-64 rotate-12 text-caramel/40 lg:block"
          />
          <div className="relative prose-measure">
            <h2 id="why-we-do-it-heading" className="display-md">
              {whyWeDoIt.heading}
            </h2>
            <p className="mt-5 font-display text-[clamp(1.6rem,4vw,2.4rem)] leading-tight font-bold text-teal-deep">
              For fun, and for the love of the game.
            </p>
            <div className="mt-5 flex flex-col gap-4">
              {whyWeDoIt.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>
        </section>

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
            This website is not a shop: nothing is listed, priced or paid for here. If you would like to buy cards from
            us, come and see us at a show or arrange a meetup. Read{" "}
            <Link href="/buy" className="link">
              how buying from us works
            </Link>
            .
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

        <AboutCommunity />
      </div>

      <div className="mt-20 sm:mt-28">
        <AboutSayHello />
      </div>

      <div className="shell pt-12 pb-6 sm:pt-16">
        <p className="prose-measure text-[0.95rem] text-ink-soft">
          {siteConfig.name} is run independently by the five of us. It is not an official outlet of the companies that
          make the cards and has no connection to them. The photos on this page are scenery; see the{" "}
          <Link href="/credits" className="link">
            photo credits
          </Link>
          .
        </p>
        <RelatedPages links={related} />
      </div>
    </>
  );
}
