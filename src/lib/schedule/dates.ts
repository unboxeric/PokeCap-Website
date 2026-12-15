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

/**
 * "Saturday, March 14, 2026" for one day, or
 * "Saturday, March 14 to Sunday, March 15, 2026" for several, in the given locale.
 */
export function formatEventDates(event: { startsOn: string; endsOn: string | null }, locale: string): string {
  const day = { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" } as const;
  const withYear = new Intl.DateTimeFormat(locale, { ...day, year: "numeric" });
  if (!event.endsOn || event.endsOn === event.startsOn) return withYear.format(dateOnly(event.startsOn));

  // Name the year once when both days share it; "to" reads better aloud than a dash.
  const sameYear = event.startsOn.slice(0, 4) === event.endsOn.slice(0, 4);
  const start = sameYear ? new Intl.DateTimeFormat(locale, day) : withYear;
  return `${start.format(dateOnly(event.startsOn))} to ${withYear.format(dateOnly(event.endsOn))}`;
}
