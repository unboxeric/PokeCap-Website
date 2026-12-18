/**
 * Works out the words on the glass badge in the home page hero.
 * Pure functions, no React and no "server-only" import, so they can be unit tested.
 */
import { dateOnly } from "@/lib/schedule/dates";
import type { VendingEvent } from "@/lib/schedule/types";

export interface NextShowBadge {
  /** "Next show", or "At a show now" while an event is running. */
  label: string;
  /** "Sat, Jan 24 in Sample City". */
  detail: string;
  /** The first day of the event, YYYY-MM-DD, for a <time> element. */
  startsOn: string;
}

const trimmed = (value: string | null | undefined) => value?.trim() || null;

/**
 * The next show for the badge, or null when nothing is on the schedule.
 *
 * `events` is the list from getSchedule(): upcoming, soonest first. `today`
 * is the date that list was worked out for. Nothing here reads the clock.
 * The place is whatever the owner typed for the city (or the venue, when
 * there is no city) and is only ever shown as plain text.
 */
export function nextShowBadge(events: readonly VendingEvent[], today: string, locale: string): NextShowBadge | null {
  const event = events[0];
  if (!event) return null;

  const place = trimmed(event.city) ?? trimmed(event.venue);
  if (event.startsOn <= today) {
    return { label: "At a show now", detail: place ?? event.title.trim(), startsOn: event.startsOn };
  }

  const date = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(dateOnly(event.startsOn));
  return { label: "Next show", detail: place ? `${date} in ${place}` : date, startsOn: event.startsOn };
}
