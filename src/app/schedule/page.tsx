import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import Link from "next/link";
import { PuffText } from "@/components/brand/puff-text";
import { ScheduleEmpty } from "@/components/schedule/schedule-empty";
import { ScheduleList } from "@/components/schedule/schedule-list";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { getSchedule } from "@/lib/schedule/queries";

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
export default async function SchedulePage() {
  const { today, events } = await getSchedule();
  /** TODO(owner): fill in `selling.inPerson` in src/config/site.ts and it appears in the note below. */
  const inPerson: string | null = siteConfig.selling.inPerson;

  return (
    <div className="shell pt-10 pb-6 sm:pt-14">
      <header>
        <PuffText as="h1" text="Card show schedule" animate className="display-lg" />
        <p className="lede mt-5">
          The shows and markets where we have a table next. Come and say hello, and bring any cards you would like an
          offer on.
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 items-start gap-x-12 gap-y-14 sm:mt-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {events.length > 0 ? <ScheduleList events={events} today={today} /> : <ScheduleEmpty />}

        <aside
          aria-labelledby="schedule-selling-heading"
          className="sticker sticker-cocoa bg-cream p-6 lg:sticky lg:top-28"
        >
          <h2 id="schedule-selling-heading" className="display-sm">
            Selling at a show
          </h2>
          <div className="mt-3 flex flex-col gap-3">
            <p>Bring the cards you would like an offer on to our table at any show on this page.</p>
            {inPerson ? <p>{inPerson}</p> : null}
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
