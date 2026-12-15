/**
 * Small date helpers for the vending schedule. Pure functions, no "server-only",
 * so they can be unit tested.
 */

/** Today's calendar date (YYYY-MM-DD) in a given time zone. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  // The en-CA locale writes dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** The last day of an event: its end date, or its start date when it lasts one day. */
export function lastDay(event: { startsOn: string; endsOn: string | null }): string {
  return event.endsOn ?? event.startsOn;
}

/** True while an event is still to come or still running on `today` (both YYYY-MM-DD). */
export function isUpcoming(event: { startsOn: string; endsOn: string | null }, today: string): boolean {
  return lastDay(event) >= today;
}

/**
 * A calendar date as a Date at noon UTC, for formatting with Intl. Noon keeps
 * the day the same in every time zone PokeCap deals in.
 */
export function dateOnly(value: string): Date {
  return new Date(`${value}T12:00:00Z`);
}

/** "Saturday, March 14, 2026", or "March 14 to 15, 2026" style ranges, in the given locale. */
export function formatEventDates(event: { startsOn: string; endsOn: string | null }, locale: string): string {
  const long = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
  if (!event.endsOn || event.endsOn === event.startsOn) return long.format(dateOnly(event.startsOn));
  return long.formatRange(dateOnly(event.startsOn), dateOnly(event.endsOn));
}
