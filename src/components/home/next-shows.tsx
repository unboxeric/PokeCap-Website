import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { ScrollTilt } from "@/components/motion/home-scroll";
import { TextEffect } from "@/components/motion/text-effect";
import { EventCard } from "@/components/schedule/event-card";
import { ButtonLink } from "@/components/ui/button";
import type { VendingEvent } from "@/lib/schedule/types";
import { cn } from "@/lib/utils";
import { BottleCap } from "./bottle-cap";

/** The home page shows at most this many dates; the schedule page has them all. */
const MAX_SHOWS = 3;

/** How the cards are laid out for one, two or three dates. */
const layouts = ["", "max-w-xl", "lg:grid-cols-2", "lg:grid-cols-3"] as const;

interface NextShowsProps {
  /** Upcoming events, soonest first: `events` from getSchedule(). */
  events: readonly VendingEvent[];
  /** `today` from getSchedule(). */
  today: string;
}

/**
 * Where PokeCap has a table next: up to three dates as Liquid Glass cards,
 * with a link to the whole schedule. With nothing on the schedule it says so
 * plainly instead.
 *
 * The cards are dealt onto the table as they scroll up the screen: each
 * starts tipped back and turned, and settles flat (ScrollTilt). They are
 * moved into place, never faded: glass cannot see the page behind it while
 * it is partly transparent.
 */
export function NextShows({ events, today }: NextShowsProps) {
  const shown = events.slice(0, MAX_SHOWS);

  return (
    <section aria-labelledby="shows-heading" className="shell pt-20 sm:pt-28">
      <TextEffect as="h2" id="shows-heading" className="display-lg">
        Where to find us next
      </TextEffect>

      {shown.length > 0 ? (
        <>
          <p className="lede mt-4">
            The shows and markets where we have a table. Come and say hello, and bring any cards you would like an offer
            on.
          </p>
          {/* The gaps leave room for the bottle caps and bubbles that peek out round each card. */}
          <ul role="list" className={cn("mt-12 grid grid-cols-1 items-start gap-x-8 gap-y-11", layouts[shown.length])}>
            {shown.map((event, index) => (
              <ScrollTilt
                as="li"
                key={event.id}
                from={{ y: 80 + index * 30, rotateX: 22, rotate: index % 2 === 0 ? -4 : 4, scale: -0.06 }}
              >
                <EventCard event={event} today={today} compact backdrop={index} headingLevel={3} />
              </ScrollTilt>
            ))}
          </ul>
        </>
      ) : (
        <div className="sticker mt-9 flex max-w-3xl flex-col items-start gap-x-6 gap-y-4 bg-foam p-6 sm:flex-row sm:p-8">
          <BottleCap tone="butter" className="w-16 sm:w-20">
            <CalendarBlankIcon weight="duotone" className="size-8 text-teal-deep sm:size-9" />
          </BottleCap>
          <div className="min-w-0">
            <h3 className="display-sm">No dates announced yet</h3>
            <p className="mt-2 max-w-[56ch]">
              As soon as a table is booked, the date and the place go on the schedule. You do not have to wait for a
              show:{" "}
              <Link href="/sell" className="link">
                tell us about your cards
              </Link>{" "}
              and we will reply by email.
            </p>
          </div>
        </div>
      )}

      <p className="mt-10">
        <ButtonLink href="/schedule" tone="lagoon">
          {shown.length > 0 ? "See the full schedule" : "Vending schedule"}
        </ButtonLink>
      </p>
    </section>
  );
}
