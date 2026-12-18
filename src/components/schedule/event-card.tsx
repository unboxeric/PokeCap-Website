/*
 * EventCard: one date on the vending schedule, drawn as a Liquid Glass card.
 *
 *   <EventCard event={event} today={today} />            the full card (schedule page)
 *   <EventCard event={event} today={today} compact />    a smaller card (home page teaser)
 *
 * Props
 *   event         a VendingEvent from getSchedule() / listUpcomingEvents() in src/lib/schedule/queries.ts
 *   today         the `today` string (YYYY-MM-DD) that getSchedule() returns. It decides the
 *                 "Today" / "Tomorrow" / "This weekend" / "This week" label. Never pass new Date() here.
 *   compact       leaves out the details paragraph and the "Event page" link, and tightens the spacing
 *   backdrop      a whole number: draws the standard decoration (a bottle cap and bubbles) behind
 *                 the card, so the glass has something to show. Give neighbouring cards 0, 1, 2, ...
 *                 so they differ. Leave it out when the card already sits over artwork of your own.
 *   headingLevel  2, 3 or 4: the level of the event title (default 3). Pick the one that follows
 *                 the heading above the card.
 *   className     extra classes for the outermost element (width, margin). Do not add opacity or a filter.
 *
 * Using it somewhere new
 *   - Glass only looks like glass with some colour or shape behind it: pass `backdrop`, or sit the
 *     card over artwork of your own.
 *   - The card arranges itself by its own width, not the screen's: under about 26rem wide the facts
 *     move below the date tile, so it also works in a narrow column.
 *   - Do not fade the card, or anything it sits inside, in with opacity, and do not put a filter,
 *     mask or clip-path on them: the glass then cannot see the page behind it. Move or scale it in.
 *   - Everything the owner typed (title, venue, city, hours, details) is shown as plain text.
 */
import { ArrowSquareOutIcon, CalendarBlankIcon, ClockIcon, MapPinIcon } from "@phosphor-icons/react/dist/ssr";
import { useId, type ComponentType, type ReactNode } from "react";
import { capClass } from "@/components/ui/button";
import { Glass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import { formatEventDates } from "@/lib/schedule/dates";
import type { VendingEvent } from "@/lib/schedule/types";
import { cn } from "@/lib/utils";
import { EventBackdrop } from "./event-backdrop";
import { dateTile } from "./event-dates";
import { EventMarker } from "./event-marker";
import { httpsUrl } from "./links";

export interface EventCardProps {
  event: VendingEvent;
  /** The date (YYYY-MM-DD) the schedule was worked out for: `today` from getSchedule(). */
  today: string;
  /** A smaller card without the details and the event link, for the home page. */
  compact?: boolean;
  /** Draw the standard decoration behind the card. A whole number; vary it between neighbouring cards. */
  backdrop?: number;
  /** Heading level of the event title. Defaults to 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

/** The colour of the strip across the top of the date tile, one per month so the months look different. */
const TILE_BANDS = ["bg-lagoon", "bg-butter", "bg-caramel", "bg-aqua", "bg-bluebell"] as const;

export function EventCard({ event, today, compact = false, backdrop, headingLevel = 3, className }: EventCardProps) {
  const Heading = `h${headingLevel}` as const;
  // A generated id, so the same event can be shown twice on one page without two elements sharing an id.
  const titleId = useId();
  const where = [event.venue, event.city].filter(Boolean).join(", ");
  const link = compact ? null : httpsUrl(event.link);
  const hasBackdrop = backdrop !== undefined;

  const card = (
    <Glass
      as="article"
      variant="panel"
      aria-labelledby={titleId}
      // "@container" lets the layout inside follow the card's own width (the @md: classes below).
      className={cn("@container", compact ? "p-4" : "p-4 sm:p-6", !hasBackdrop && className)}
    >
      {/*
        Narrow card: the date tile and the title share the first row, the facts run full width below.
        Wide card: the tile stands on the left and everything else sits beside it.
      */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3.5 @md:grid-rows-[auto_1fr] @md:gap-y-0 @lg:gap-x-6">
        <DateTile event={event} compact={compact} />

        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5 self-center @md:self-start">
          <Heading
            id={titleId}
            className={cn(
              "min-w-0 [overflow-wrap:anywhere]",
              compact ? "font-display text-[1.1rem] leading-tight" : "display-sm",
            )}
          >
            {event.title}
          </Heading>
          <EventMarker startsOn={event.startsOn} endsOn={event.endsOn} today={today} className="shrink-0" />
        </div>

        <div className={cn("col-span-2 min-w-0 @md:col-span-1 @md:col-start-2", compact ? "@md:mt-2" : "@md:mt-3")}>
          <dl className={cn("flex flex-col gap-1.5", compact && "text-[0.95rem]")}>
            <Fact Icon={CalendarBlankIcon} label="When">
              <time dateTime={event.startsOn}>{formatEventDates(event, siteConfig.formatLocale)}</time>
            </Fact>
            {where ? (
              <Fact Icon={MapPinIcon} label="Where">
                {where}
              </Fact>
            ) : null}
            {event.hours ? (
              <Fact Icon={ClockIcon} label="Hours">
                {event.hours}
              </Fact>
            ) : null}
          </dl>

          {!compact && event.details ? (
            // pre-line keeps the line breaks the owner typed; the text itself is never treated as HTML.
            <p className="mt-3 max-w-[60ch] [overflow-wrap:anywhere] whitespace-pre-line">{event.details}</p>
          ) : null}

          {link ? (
            <p className="mt-4">
              {/* The link was typed in by a person, so it gets no trust: nofollow, and no access to this window. */}
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className={capClass({ tone: "paper", size: "sm" })}
              >
                Event page
                <span className="visually-hidden"> for {event.title} (opens in a new tab)</span>
                <ArrowSquareOutIcon aria-hidden="true" weight="bold" className="size-4" />
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </Glass>
  );

  if (!hasBackdrop) return card;
  return (
    // The decoration is placed against this wrapper, so it always hugs the card itself.
    <div className={cn("relative", className)}>
      <EventBackdrop index={backdrop} />
      {card}
    </div>
  );
}

/**
 * The bold "calendar page" on the left of a card: month, day, and the weekday
 * or the last day. It repeats the date written out next to it, so it is hidden
 * from screen readers.
 */
function DateTile({ event, compact }: { event: VendingEvent; compact: boolean }) {
  const tile = dateTile(event, siteConfig.formatLocale);
  return (
    <div
      aria-hidden="true"
      className={cn(
        "-rotate-2 overflow-hidden rounded-2xl border-[length:var(--outline-width)] border-pine bg-paper text-center shadow-sticker-sm @md:row-span-2",
        compact ? "w-[4.25rem]" : "w-[4.5rem] @lg:w-24",
      )}
    >
      <div
        className={cn(
          "border-b-[length:var(--outline-width)] border-pine py-0.5 font-display font-semibold",
          compact ? "text-[0.9rem]" : "text-[0.95rem] @lg:text-[1.05rem]",
          TILE_BANDS[tile.monthIndex % TILE_BANDS.length],
        )}
      >
        {tile.month}
      </div>
      <div
        className={cn(
          "tabular pt-1.5 font-display leading-none font-bold",
          compact ? "text-[1.9rem]" : "text-[2.1rem] @lg:pt-2 @lg:text-[2.75rem]",
        )}
      >
        {tile.day}
      </div>
      <div
        className={cn(
          "px-1 pt-0.5 pb-1.5 leading-tight font-bold",
          compact ? "text-[0.72rem]" : "text-[0.75rem] @lg:pb-2 @lg:text-[0.85rem]",
        )}
      >
        {tile.foot}
      </div>
    </div>
  );
}

/** One line of facts: an icon, a label for screen readers, and the answer. */
function Fact({
  Icon,
  label,
  children,
}: {
  Icon: ComponentType<{ className?: string; weight?: "bold"; "aria-hidden"?: "true" }>;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2">
      <dt className="shrink-0">
        {/* Sized to the line of text, so the icon lines up with the first line when the answer wraps. */}
        <Icon aria-hidden="true" weight="bold" className="mt-[0.22em] size-[1.15em]" />
        <span className="visually-hidden">{label}</span>
      </dt>
      <dd className="min-w-0 font-semibold [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}
