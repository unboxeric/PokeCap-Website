import Link from "next/link";
import { ArrowRightIcon, CalendarBlankIcon, CheckCircleIcon } from "@phosphor-icons/react/dist/ssr";
import { ContentPage, ContentSection, type RelatedLink } from "@/components/content/content-page";
import { RichLine } from "@/components/content/prose";
import { SellPanel } from "@/components/guides/guide-page";
import { ActionDivider, ShowTableArt } from "@/components/motion/action-sticker-art";
import { glassClass } from "@/components/ui/glass";
import { EventCard } from "@/components/schedule/event-card";
import { NextShowCountdown } from "@/components/schedule/next-show-countdown";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { ButtonLink } from "@/components/ui/button";
import {
  beforeYouBuy,
  beforeYouBuyIntro,
  buyHeading,
  buyLede,
  buyMeta,
  buySell,
  buyToc,
  fromUs,
  meetup,
  otherPlacesIntro,
  placeKinds,
  showsEmpty,
  showsIntro,
  showsNote,
} from "@/content/buy";
import { guidePath } from "@/content/guides/registry";
import { getSchedule } from "@/lib/schedule/queries";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { PagePhoto } from "@/components/guides/figures/guide-photo";

export const metadata = pageMetadata(buyMeta);

/** This page shows at most this many dates; the schedule page has them all. */
const MAX_SHOWS = 3;

const related: readonly RelatedLink[] = [
  { href: "/schedule", label: "Vending schedule", detail: "Every show where we have a table next." },
  {
    href: guidePath("card-show-tips"),
    label: "Your first card show",
    detail: "What a show is like, and how buying at a table works.",
  },
  { href: "/contact", label: "Contact us", detail: "Ask about a card, or arrange a meetup." },
];

/**
 * /buy: where to buy Pokémon cards in Ottawa.
 *
 * This is an information page, NOT a shop: PokeCap sells in person only, and
 * nothing here is listed, priced, ordered or paid for. Do not add card
 * pictures, prices, a stock list or an "ask to buy" form. The words are in
 * src/content/buy.ts.
 *
 * The only thing read is getSchedule(), which is cached and the same for
 * every visitor, so the page is built ahead of time. Event text comes from
 * the database: EventCard shows it as plain text only.
 */
export default async function BuyPage() {
  const { today, events } = await getSchedule();
  const shown = events.slice(0, MAX_SHOWS);
  const [fromUsSection, showsSection, meetupSection, otherSection, checksSection] = buyToc;

  return (
    <ContentPage
      title={buyHeading}
      lede={buyLede}
      toc={buyToc}
      related={related}
      meta={shown.length > 0 ? <NextShowCountdown events={events} today={today} /> : undefined}
      art={<ShowTableArt className="mx-auto w-full max-w-[17rem] lg:w-[20rem] lg:max-w-none" />}
      breadcrumbs={<Breadcrumbs trail={[{ label: "Buy from us", path: buyMeta.path }]} />}
    >
      <ContentSection id={fromUsSection.id} title={fromUsSection.title} blocks={fromUs} />

      <ContentSection id={showsSection.id} title={showsSection.title} measure={false} className="max-w-3xl">
        {shown.length > 0 ? (
          <>
            <p className="prose-measure">{showsIntro}</p>
            {/* The gaps leave room for the bottle caps and bubbles that peek out round each card. */}
            <ul role="list" className="my-4 flex max-w-xl flex-col gap-10">
              {shown.map((event, index) => (
                <li key={event.id}>
                  <EventCard event={event} today={today} compact backdrop={index} headingLevel={3} />
                </li>
              ))}
            </ul>
            <p className="prose-measure text-ink-soft">{showsNote}</p>
          </>
        ) : (
          <p className={`prose-measure flex gap-3 p-5 ${glassClass("panel")} sticker-flat`}>
            <CalendarBlankIcon aria-hidden="true" weight="duotone" className="mt-0.5 size-6 shrink-0 text-teal-deep" />
            <span>
              <RichLine line={showsEmpty} />
            </span>
          </p>
        )}
        <p>
          <ButtonLink href="/schedule" tone="lagoon">
            {shown.length > 0 ? "See the full schedule" : "Vending schedule"}
          </ButtonLink>
        </p>
      </ContentSection>

      <ContentSection id={meetupSection.id} title={meetupSection.title} blocks={meetup}>
        <p>
          <ButtonLink href="/contact" tone="paper">
            Send us a message
          </ButtonLink>
        </p>
      </ContentSection>

      <PagePhoto page="buy" />

      <ActionDivider tone="cocoa" />

      <ContentSection id={otherSection.id} title={otherSection.title} measure={false} className="max-w-4xl">
        <p className="prose-measure">{otherPlacesIntro}</p>
        <ul className="glass-stage glass-stage-warm grid grid-cols-1 gap-4 sm:grid-cols-2">
          {placeKinds.map((kind) => (
            <li key={kind.id} className={`flex flex-col gap-2 p-5 sm:last:odd:col-span-2 ${glassClass("tile")}`}>
              <h3 className="display-sm">{kind.title}</h3>
              <p>{kind.body}</p>
              <p className="text-ink-soft">
                <strong className="text-ink">Good for: </strong>
                {kind.goodFor}
              </p>
              {kind.more ? (
                <p className="mt-auto">
                  <Link href={kind.more.href} className="link inline-flex min-h-11 items-center gap-1.5">
                    {kind.more.label}
                    <ArrowRightIcon aria-hidden="true" weight="bold" className="size-4 shrink-0" />
                  </Link>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </ContentSection>

      <ContentSection id={checksSection.id} title={checksSection.title}>
        <p>{beforeYouBuyIntro}</p>
        <ul role="list" className="flex flex-col gap-4">
          {beforeYouBuy.map((line, index) => (
            <li key={index} className="flex gap-3">
              <CheckCircleIcon aria-hidden="true" weight="duotone" className="mt-0.5 size-6 shrink-0 text-teal-deep" />
              <span className="min-w-0">
                <RichLine line={line} />
              </span>
            </li>
          ))}
        </ul>
      </ContentSection>

      <SellPanel id={buySell.id} heading={buySell.heading} body={buySell.body} />
    </ContentPage>
  );
}
