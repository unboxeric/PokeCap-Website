import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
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
import { CardArt } from "@/components/cards/card-art";
import { HoloCard } from "@/components/cards/holo-card";
import { ContentPage, ContentSection, TrademarkNotice, type RelatedLink } from "@/components/content/content-page";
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
import { socialProfiles } from "@/content/facts";
import type { CardArtData } from "@/lib/cards/types";
import { cn } from "@/lib/utils";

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
  { href: "/faq", label: "Questions", detail: "Quick answers about selling, offers and meeting us." },
];

const activityStyle: Record<AboutActivity["id"], { Icon: Icon; tone: ButtonTone; surface: string }> = {
  buying: { Icon: HandCoinsIcon, tone: "caramel", surface: "sticker-cocoa bg-cream" },
  vending: { Icon: StorefrontIcon, tone: "lagoon", surface: "bg-foam" },
};

const promiseIcons: Record<AboutPromise["id"], Icon> = {
  answer: ChatCircleDotsIcon,
  "no-obligation": HandshakeIcon,
  "no-payments": ProhibitIcon,
  details: LockKeyIcon,
};

/** Drawn for decoration only: the kinds of thing people bring us. Nothing here is for sale. */
const fanCards = {
  left: { name: "Sealed box", category: "sealed", element: "water" },
  centre: { name: "Single card", category: "singles", element: "lightning" },
  right: { name: "Graded card", category: "graded", element: "fire", gradingCompany: "Grade", grade: 9 },
} as const satisfies Record<string, CardArtData>;

/** Three illustrated cards, fanned out beside the title. */
function CardFan() {
  return (
    <div aria-hidden="true" className="relative mx-auto h-56 w-72 shrink-0 sm:h-64 sm:w-80 lg:mr-6">
      <CardArt product={fanCards.left} className="absolute top-6 left-2 w-32 -rotate-12 shadow-float sm:w-36" />
      <CardArt product={fanCards.right} className="absolute top-6 right-2 w-32 rotate-12 shadow-float sm:w-36" />
      <HoloCard
        idle
        tilt={0.8}
        className="absolute top-0 left-1/2 -ml-[4.25rem] w-[8.5rem] shadow-float sm:-ml-[4.75rem] sm:w-[9.5rem]"
      >
        <CardArt product={fanCards.centre} />
      </HoloCard>
    </div>
  );
}

export default function AboutPage() {
  const socials = socialProfiles();

  return (
    <ContentPage
      title={`About ${siteConfig.name}`}
      lede={`${siteConfig.name} buys Pokémon cards and collections, and sets up a table at card shows. We deal with collectors in ${siteConfig.serviceArea}.`}
      art={<CardFan />}
      related={related}
    >
      <ContentSection id="what-we-do" title="What we do" measure={false}>
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {aboutActivities.map((activity) => {
            const { Icon: ActivityIcon, tone, surface } = activityStyle[activity.id];
            return (
              <li key={activity.id} className={cn("sticker flex flex-col items-start p-5 sm:p-6", surface)}>
                <ActivityIcon aria-hidden="true" weight="duotone" className="size-10 text-teal-deep" />
                <h3 className="display-sm mt-3">{activity.title}</h3>
                <p className="mt-2 mb-5 text-ink-soft">{activity.body}</p>
                <ButtonLink href={activity.link.href} tone={tone} className="mt-auto">
                  {activity.link.label}
                </ButtonLink>
              </li>
            );
          })}
        </ul>
        <p className="prose-measure">
          This website is not a shop. Nothing is listed, priced or paid for here. If you would like to buy cards from
          us, come and see us at a show.
        </p>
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
      </ContentSection>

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
          {siteConfig.name} is run independently. It is not an official outlet of the companies that make the cards, and
          it has no connection to them.
        </p>
        <TrademarkNotice />
      </ContentSection>

      <ContentSection id="say-hello" title="Say hello">
        <p>
          Questions about selling, a show or anything else are always welcome. Email{" "}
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
            {socials.map((profile) => (
              <li key={profile.key}>
                <a
                  className="link inline-flex min-h-11 items-center"
                  href={profile.href}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {profile.label}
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
