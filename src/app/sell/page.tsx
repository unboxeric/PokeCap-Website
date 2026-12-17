import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  CalendarDotsIcon,
  CardsThreeIcon,
  HandshakeIcon,
  MedalIcon,
  PackageIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react/dist/ssr";
import { PuffText } from "@/components/brand/puff-text";
import { ExampleShelf } from "@/components/cards/example-shelf";
import { JumpLink } from "@/components/forms/jump-link";
import { SellForm } from "@/components/forms/sell-form";
import { JsonLd } from "@/components/content/json-ld";
import { BottleCap, type CapTone } from "@/components/home/bottle-cap";
import { ActionSleeve } from "@/components/motion/action-sleeve";
import { ActionDivider, binderClass } from "@/components/motion/action-sticker-art";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { ButtonLink } from "@/components/ui/button";
import { glassClass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import { cardExamples } from "@/data/card-examples";
import { facts, payoutList } from "@/content/facts";
import { guide, guidePath } from "@/content/guides/registry";
import { publicEnv } from "@/lib/env";
import { serverFeatures } from "@/lib/env.server";
import { buyingServiceJsonLd } from "@/lib/seo/structured-data";
import { FULL_WIDTH_PHOTO_SIZES, PagePhoto } from "@/components/guides/figures/guide-photo";

export const metadata: Metadata = pageMetadata({
  title: "Sell Pokémon cards in Ottawa",
  description:
    "Sell Pokémon cards in Ottawa: single cards, sealed product, graded cards or a whole collection. Send the form, or meet us at a show or a local meetup.",
  path: "/sell",
});

/**
 * /sell: the main page of the site.
 *
 * Nothing is bought or paid for on this page. A seller describes their cards,
 * the owner reads the request in the admin area and replies by email, and
 * everything after that (the offer, how the cards change hands, how the seller
 * is paid) is agreed between the two of them.
 *
 * The page promises nothing that is not in src/config/site.ts. The facts under
 * `selling` there start out empty (null). Fill one in and it appears here by
 * itself: in the steps, in "Good to know", and in the form's payout choices.
 */

/** "as soon as we can" -> "As soon as we can", for use on its own line. */
function sentenceCase(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const steps: readonly { title: string; body: ReactNode }[] = [
  {
    title: "Tell us what you have",
    body: "Fill in the form on this page. A rough count, a short description and a link to a few photos are plenty to start with.",
  },
  {
    title: "We look and reply with an offer",
    body: (
      <>
        We read your request and reply by email. If we need more detail or photos, we ask. If your cards are something
        we can buy, we make you an offer. If they are not, we tell you that too.
        {facts.offerTime ? ` Working out an offer usually takes ${facts.offerTime}.` : null}
      </>
    ),
  },
  {
    title: "You decide",
    body: "Take the offer or leave it. Nothing is agreed until you say yes.",
  },
  {
    title: "We sort out payment and handover",
    body: (
      <>
        We agree with you by email how the cards get to us and how you are paid. Or we do both face to face, at a show
        or a meetup in {siteConfig.inPerson.meetupArea}: the{" "}
        <Link href="/schedule" className="link">
          vending schedule
        </Link>{" "}
        lists where our table will be next.
      </>
    ),
  },
];

const buying = [
  {
    Icon: CardsThreeIcon,
    title: "Single cards",
    body: "Individual cards, whether they live loose, in sleeves or in a binder.",
  },
  {
    Icon: PackageIcon,
    title: "Sealed product",
    body: "Boxes, packs and other items that are still factory sealed.",
  },
  {
    Icon: MedalIcon,
    title: "Graded cards",
    body: "Cards already graded and sealed in a case by a grading company.",
  },
  {
    Icon: SquaresFourIcon,
    title: "Whole collections",
    body: "Binders, boxes and mixed lots. You do not need to list every card.",
  },
] as const;

/** The guides most useful before selling. Titles come from the guide list, so they never drift. */
const sellerGuides = ["old-pokemon-cards", "valuable-pokemon-cards", "where-to-sell-pokemon-cards"].map(guide);

/** The two ways to meet in person (owner confirmed in src/config/site.ts). */
const inPersonWays = [
  {
    Icon: CalendarDotsIcon,
    title: "At our table at a show",
    body: "Bring your cards to any show on the schedule and we can look through them together at the table.",
    href: "/schedule",
    label: "See the show schedule",
  },
  {
    Icon: HandshakeIcon,
    title: "At a meetup we arrange",
    body: `Send the form below with what you have, and we will agree a time and place in ${siteConfig.inPerson.meetupArea} by email.`,
    href: "#sell-form",
    label: "Start with the form",
  },
] as const;

const photoTips = [
  "Lay the cards on a plain surface in good, even light. Daylight near a window works well.",
  "Photograph the front and the back of the cards you think are the best.",
  "For a big collection, a few shots of open binder pages or boxes give us the picture.",
  "Put the photos in a shared album or folder, let anyone with the link view it, and paste that link into the form.",
] as const;

/**
 * The short facts in the "Good to know" box. A fact the owner has not
 * confirmed yet (null in the config) is simply left out.
 */
function goodToKnow(): { term: string; detail: string }[] {
  const items = [
    { term: "When we reply", detail: sentenceCase(facts.responseTime) },
    { term: "Who can sell to us", detail: `People in ${facts.serviceArea}` },
  ];
  if (facts.offerTime) items.push({ term: "How long an offer takes", detail: `Usually ${facts.offerTime}` });
  if (facts.payoutMethods) items.push({ term: "How we pay", detail: sentenceCase(payoutList(facts.payoutMethods)) });
  if (facts.postagePaidBy) {
    items.push({
      term: "Postage",
      detail:
        facts.postagePaidBy === "seller"
          ? "If you post your cards to us, you pay the postage"
          : "If you post your cards to us, we cover the postage",
    });
  }
  if (facts.minimumCollection) {
    items.push({ term: "Smallest collection we look at", detail: sentenceCase(facts.minimumCollection) });
  }
  if (facts.inPerson) items.push({ term: "Meeting in person", detail: facts.inPerson });
  return items;
}

/** One colour per step's bottle cap, so the four read as a row of different caps. */
const stepCaps: readonly CapTone[] = ["aqua", "butter", "bluebell", "caramel"];

/**
 * The card in the sleeve at the top, named by id: it stays the same card if
 * the list is reordered, and the admin media log can tell which card this page shows.
 */
const sleeveCard = cardExamples.find((card) => card.id === "charizard-ex-151") ?? cardExamples[0];

export default function SellPage() {
  return (
    <div className="shell pt-10 pb-6 sm:pt-14">
      <Breadcrumbs trail={[{ label: "Sell us your cards", path: "/sell" }]} className="mb-4 sm:mb-6" />
      {/* Tells search engines what this page offers: PokeCap buys cards in Ottawa. */}
      <JsonLd data={buyingServiceJsonLd(publicEnv.siteUrl)} />
      {/* The page's surfaces are Liquid Glass; each .glass-stage paints soft colour behind its group so the glass reads. */}
      <header className="glass-stage grid grid-cols-1 items-center gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className={`min-w-0 p-5 sm:p-8 ${glassClass("panel")}`}>
          <PuffText as="h1" text="Sell your Pokémon cards in Ottawa" animate className="display-lg" />
          <p className="lede mt-5">
            Clearing out a binder, or parting with one special card? Tell us what you have. We take a look, reply by
            email, and you decide what happens next.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
            <JumpLink targetId="sell-form" focusId="sell-form-heading" tone="lagoon" size="lg">
              Start your request
            </JumpLink>
            <ButtonLink href="/schedule" tone="paper" size="lg">
              Find us at a show
            </ButtonLink>
          </div>
        </div>
        {sleeveCard ? <ActionSleeve card={sleeveCard} className="hidden md:block" /> : null}
      </header>

      <PagePhoto page="sell" priority sizes={FULL_WIDTH_PHOTO_SIZES} className="mt-12" />

      <ActionDivider className="mt-12" />

      <section aria-labelledby="sell-steps-heading" className="mt-12">
        <h2 id="sell-steps-heading" className="display-md">
          How selling to us works
        </h2>
        {/* role="list" keeps the list announced as a list in Safari once the default numbers are styled away. */}
        <ol
          role="list"
          className="glass-stage glass-stage-cool mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {steps.map((step, index) => (
            <li key={step.title} className={`flex flex-col p-5 pt-4 ${glassClass("tile")}`}>
              <span className="glass-tile-badge -ml-1 inline-flex">
                <BottleCap
                  tone={stepCaps[index % stepCaps.length]}
                  cocoa={stepCaps[index % stepCaps.length] === "caramel"}
                  className="w-16"
                >
                  <span className="font-display text-2xl font-bold text-ink">{index + 1}</span>
                </BottleCap>
              </span>
              <h3 className="display-sm mt-3">
                <span className="visually-hidden">Step {index + 1}: </span>
                {step.title}
              </h3>
              <p className="mt-2 text-ink-soft">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="sell-buying-heading" className="mt-16">
        <h2 id="sell-buying-heading" className="display-md">
          Examples of what we buy
        </h2>
        <p className="prose-measure mt-3">
          Pokémon cards, from one card to several boxes. Not sure whether yours counts? Send the request anyway and we
          will tell you.
        </p>
        <ul className="glass-stage glass-stage-warm mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {buying.map(({ Icon, title, body }) => (
            <li key={title} className={`flex gap-3 p-5 lg:flex-col ${glassClass("tile")} sticker-flat`}>
              <span
                aria-hidden="true"
                className="glass-tile-badge grid size-12 shrink-0 place-items-center rounded-2xl border-[length:var(--outline-width)] border-pine bg-paper shadow-[var(--shadow-sticker-sm)]"
              >
                <Icon weight="duotone" className="size-7 text-teal-deep" />
              </span>
              <div className="min-w-0">
                <h3 className="display-sm">{title}</h3>
                <p className="mt-1 text-ink-soft">{body}</p>
              </div>
            </li>
          ))}
        </ul>
        {/* The same photos as under this heading on the home page: sealed product (with its credit) and graded cards. */}
        <ExampleShelf className="mt-8" />
      </section>

      <section id="in-person" aria-labelledby="sell-in-person-heading" className="mt-16 scroll-mt-28">
        <h2 id="sell-in-person-heading" className="display-md">
          Selling in person in {siteConfig.location.city}
        </h2>
        <p className="prose-measure mt-3">
          We are based in {siteConfig.location.city}, {siteConfig.location.region}. There is no shop to visit, so we
          meet people face to face instead.
        </p>
        <ul className="glass-stage mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {inPersonWays.map(({ Icon, title, body, href, label }) => (
            <li key={title} className={`flex flex-col items-start p-5 sm:p-6 ${glassClass("tile")}`}>
              <span
                aria-hidden="true"
                className="glass-tile-badge grid size-14 place-items-center rounded-full border-[length:var(--outline-width)] border-pine bg-butter"
              >
                <Icon weight="duotone" className="size-8 text-ink" />
              </span>
              <h3 className="display-sm mt-3">{title}</h3>
              <p className="mt-1 mb-3 text-ink-soft">{body}</p>
              {/* A plain <a> for the jump to the form on this page; Link for another page. */}
              {href.startsWith("#") ? (
                <a href={href} className="link mt-auto inline-flex min-h-11 items-center">
                  {label}
                </a>
              ) : (
                <Link href={href} className="link mt-auto inline-flex min-h-11 items-center">
                  {label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>

      <ActionDivider tone="cocoa" className="mt-14" />

      <div className="glass-stage glass-stage-cool mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-10">
        <section
          id="sell-form"
          aria-labelledby="sell-form-heading"
          className={`scroll-mt-28 py-5 pr-5 pl-12 sm:py-8 sm:pr-8 sm:pl-16 ${glassClass("panel")}`}
        >
          {/* The binder page's ring holes and margin line, drawn over the glass down the left edge. */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 w-10 rounded-l-[inherit] ${binderClass}`}
          />
          {/* tabIndex -1: "Start your request" at the top of the page moves keyboard focus here. */}
          <h2 id="sell-form-heading" tabIndex={-1} className="display-md mb-5">
            Tell us about your cards
          </h2>
          <SellForm connected={serverFeatures.supabaseAdmin} />
        </section>

        <aside aria-label="Tips and help" className="flex flex-col gap-8">
          <section aria-labelledby="sell-facts-heading" className={`p-6 ${glassClass("panel")} sticker-cocoa`}>
            <h2 id="sell-facts-heading" className="display-sm">
              Good to know
            </h2>
            <dl className="mt-4 flex flex-col gap-3">
              {goodToKnow().map((item) => (
                <div key={item.term}>
                  <dt className="font-bold">{item.term}</dt>
                  <dd className="text-ink-soft">{item.detail}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="sell-photos-heading" className={`p-6 ${glassClass("panel")}`}>
            <h2 id="sell-photos-heading" className="display-sm">
              Photos that help us
            </h2>
            <p className="mt-2 text-[0.95rem] text-ink-soft">
              Photos are optional, but they make it much easier to give you a fair answer.
            </p>
            <ul className="mt-4 flex list-disc flex-col gap-2 pl-5">
              {photoTips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="sell-help-heading" className={`p-6 ${glassClass("panel")}`}>
            <h2 id="sell-help-heading" className="display-sm">
              Before you start
            </h2>
            {/* Each link is a full 44px tall, so it is easy to hit with a thumb. */}
            <ul className="mt-2 flex flex-col gap-2">
              <li>
                <Link href="/condition-guide" className="link inline-flex min-h-11 items-center">
                  Condition guide
                </Link>
                <p className="text-[0.95rem] text-ink-soft">
                  The words we use for the state a card is in, so you can describe yours.
                </p>
              </li>
              {sellerGuides.map((entry) => (
                <li key={entry.slug}>
                  <Link href={guidePath(entry.slug)} className="link inline-flex min-h-11 items-center">
                    {entry.heading}
                  </Link>
                  <p className="text-[0.95rem] text-ink-soft">{entry.summary}</p>
                </li>
              ))}
              <li>
                <Link href="/faq" className="link inline-flex min-h-11 items-center">
                  Common questions
                </Link>
                <p className="text-[0.95rem] text-ink-soft">Answers to the things sellers ask us most.</p>
              </li>
              <li>
                <Link href="/contact" className="link inline-flex min-h-11 items-center">
                  Send us a message
                </Link>
                <p className="text-[0.95rem] text-ink-soft">
                  Or email{" "}
                  <a className="link [overflow-wrap:anywhere]" href={`mailto:${siteConfig.contact.email}`}>
                    {siteConfig.contact.email}
                  </a>
                  .
                </p>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
