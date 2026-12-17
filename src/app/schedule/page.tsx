import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import Link from "next/link";
import { HandshakeIcon, MapPinIcon, StorefrontIcon } from "@phosphor-icons/react/dist/ssr";
import { PuffText } from "@/components/brand/puff-text";
import { ScheduleEmpty } from "@/components/schedule/schedule-empty";
import { ScheduleList } from "@/components/schedule/schedule-list";
import { NextShowCountdown } from "@/components/schedule/next-show-countdown";
import { ActionDivider, CalendarStripArt } from "@/components/motion/action-sticker-art";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { ButtonLink } from "@/components/ui/button";
import { glassClass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import { getSchedule } from "@/lib/schedule/queries";
import { FULL_WIDTH_PHOTO_SIZES, PagePhoto } from "@/components/guides/figures/guide-photo";

export const metadata: Metadata = pageMetadata({
  title: "Card show schedule: where our table is next",
  description:
    "The card shows where Ottawa-based PokeCap has a table next, with dates, hours and venues. Come and buy in person, or bring cards for an offer.",
  path: "/schedule",
});

/**
 * /schedule: where PokeCap is vending next.
 *
 * The only thing this page reads is getSchedule(), which is cached and the
 * same for every visitor, so the page is built ahead of time. It refreshes
 * about once an hour and straight after the owner changes the schedule in the
 * admin area. With no database connected the list is empty and the page says
 * that no dates have been announced.
 *
 * Event text comes from the database, so it is only ever shown as plain text
 * and is never put into structured data (JSON-LD) here.
 */
const { city } = siteConfig.location;
const { meetupArea } = siteConfig.inPerson;

/** Shown under "No dates announced yet": what still works between shows, so the empty page has somewhere to go. */
const betweenShows = [
  {
    Icon: HandshakeIcon,
    title: "Arrange a meetup",
    body: `We meet people in ${meetupArea}. Tell us what you have and we will agree a time and place by email.`,
    href: "/sell",
    label: "Sell us your cards",
  },
  {
    Icon: StorefrontIcon,
    title: "Buy from us in person",
    body: "We sell cards at our table and at meetups, never through this website.",
    href: "/buy",
    label: "How buying works",
  },
  {
    Icon: MapPinIcon,
    title: `Based in ${city}`,
    body: "There is no shop to visit. New shows appear on this page as soon as a table is booked.",
    href: "/guides/card-show-tips",
    label: "Your first card show",
  },
] as const;

export default async function SchedulePage() {
  const { today, events } = await getSchedule();
  /** selling.inPerson from src/config/site.ts; the note below leaves it out when it is empty. */
  const inPerson: string | null = siteConfig.selling.inPerson;

  return (
    <div className="shell pt-10 pb-6 sm:pt-14">
      <Breadcrumbs trail={[{ label: "Show schedule", path: "/schedule" }]} className="mb-4 sm:mb-6" />
      <header className="glass-stage grid grid-cols-1 items-center gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className={`min-w-0 p-5 sm:p-8 ${glassClass("panel")}`}>
          <PuffText as="h1" text="Card show schedule" animate className="display-lg" />
          <p className="lede mt-5">
            The card shows around {city} where we have a table next. Come and say hello, buy in person, and bring any
            cards you would like an offer on.
          </p>
          <NextShowCountdown events={events} today={today} className="mt-6" />
        </div>
        <CalendarStripArt className="mx-auto w-full max-w-[19rem] lg:w-[22rem] lg:max-w-none" />
      </header>

      <PagePhoto page="schedule" priority sizes={FULL_WIDTH_PHOTO_SIZES} className="mt-10 sm:mt-12" />

      <ActionDivider className="mt-10 sm:mt-12" />

      <div className="mt-10 grid grid-cols-1 items-start gap-x-12 gap-y-14 sm:mt-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {events.length > 0 ? (
          <ScheduleList events={events} today={today} />
        ) : (
          <div className="flex min-w-0 flex-col gap-8">
            <ScheduleEmpty />
            <section aria-labelledby="between-shows-heading">
              <h2 id="between-shows-heading" className="display-md">
                Between shows
              </h2>
              <ul className="glass-stage glass-stage-cool mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
                {betweenShows.map(({ Icon, title, body, href, label }) => (
                  <li key={title} className={`flex flex-col items-start p-5 ${glassClass("tile")}`}>
                    <span
                      aria-hidden="true"
                      className={`glass-tile-badge grid size-14 place-items-center rounded-full border-[length:var(--outline-width)] border-pine bg-aqua`}
                    >
                      <Icon weight="duotone" className="size-8 text-ink" />
                    </span>
                    <h3 className="display-sm mt-3">{title}</h3>
                    <p className="mt-1 mb-3 text-ink-soft">{body}</p>
                    <Link href={href} className="link mt-auto inline-flex min-h-11 items-center">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        <aside
          aria-labelledby="schedule-selling-heading"
          className={`p-6 lg:sticky lg:top-28 ${glassClass("panel")} sticker-cocoa`}
        >
          <h2 id="schedule-selling-heading" className="display-sm">
            Meeting us in person
          </h2>
          <div className="mt-3 flex flex-col gap-3">
            <p>
              Bring the cards you would like an offer on to our table at any show on this page, or{" "}
              <Link href="/buy" className="link">
                buy from us
              </Link>{" "}
              while you are there.
            </p>
            {/* The same lead-in as the FAQ, so the config's phrase reads as a sentence here too. */}
            {inPerson ? (
              <p>
                <strong>Where we meet people: </strong>
                {inPerson}
              </p>
            ) : null}
            <p>
              Our condition guide explains how we describe the state a card is in, which helps when you are sorting what
              to bring.
            </p>
            <p>
              Have a lot to show us, or cannot make it to a show? Tell us about your cards and we will reply by email.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <ButtonLink href="/sell" tone="caramel">
              Sell us your cards
            </ButtonLink>
            <Link href="/condition-guide" className="link inline-flex min-h-11 items-center">
              Condition guide
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
