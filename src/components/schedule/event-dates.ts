/**
 * Date sums for the schedule cards. Pure functions with no "server-only"
 * import, so they can be unit tested and used in the browser.
 *
 * Every date here is a calendar day written YYYY-MM-DD. Nothing in this file
 * reads the clock: "today" is always handed in.
 */
import { dateOnly, lastDay } from "@/lib/schedule/dates";
import type { VendingEvent } from "@/lib/schedule/types";

type EventDates = Pick<VendingEvent, "startsOn" | "endsOn">;

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A YYYY-MM-DD day as a count of days, or null when the text is not a real date. */
function dayNumber(value: string): number | null {
  const match = ISO_DAY.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const time = Date.UTC(year, month - 1, day);
  const check = new Date(time);
  // Date.UTC quietly rolls "2027-02-31" over into March; treat that as not a date.
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return Math.round(time / DAY_MS);
}

/** How soon an event is, when that is worth pointing out. */
export type EventMarker = "finished" | "today" | "tomorrow" | "this-weekend" | "this-week";

/** The words shown for each marker. */
export const MARKER_LABELS: Record<EventMarker, string> = {
  finished: "Finished",
  today: "Today",
  tomorrow: "Tomorrow",
  "this-weekend": "This weekend",
  "this-week": "This week",
};

/**
 * Works out the marker for an event, or null when it is further away.
 *
 * - "today": the event is on today (for an event of several days, any of its days).
 * - "tomorrow": it starts tomorrow.
 * - "this-weekend": it starts on the Saturday or Sunday of the week `today` is in.
 * - "this-week": it starts on another day before that Sunday.
 * - "finished": its last day has passed (only seen if a page is shown late).
 *
 * Weeks run Monday to Sunday.
 */
export function eventMarker(event: EventDates, today: string): EventMarker | null {
  const now = dayNumber(today);
  const start = dayNumber(event.startsOn);
  const end = dayNumber(lastDay(event));
  if (now === null || start === null || end === null) return null;

  if (end < now) return "finished";
  if (start <= now) return "today";
  if (start === now + 1) return "tomorrow";

  // 0 is Sunday, 6 is Saturday.
  const weekday = new Date(now * DAY_MS).getUTCDay();
  const sunday = now + ((7 - weekday) % 7);
  if (start === sunday || start === sunday - 1) return "this-weekend";
  if (start < sunday) return "this-week";
  return null;
}

/** The three lines of the date tile on a card. */
export interface DateTile {
  /** Short month of the first day, such as "Jan". */
  month: string;
  /** Day of the month of the first day, such as "24". */
  day: string;
  /** The weekday for a one-day event ("Sat"), or where a longer one ends ("to Jan 25"). */
  foot: string;
  /** 0 to 11, used to pick the tile's colour. */
  monthIndex: number;
}

export function dateTile(event: EventDates, locale: string): DateTile {
  const start = dateOnly(event.startsOn);
  const part = (date: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(date);

  const oneDay = !event.endsOn || event.endsOn === event.startsOn;
  return {
    month: part(start, { month: "short" }),
    day: part(start, { day: "numeric" }),
    foot: oneDay
      ? part(start, { weekday: "short" })
      : `to ${part(dateOnly(lastDay(event)), { month: "short", day: "numeric" })}`,
    monthIndex: start.getUTCMonth(),
  };
}

/** The events of one calendar month. */
export interface MonthGroup<T> {
  /** "2027-01": stable, and safe to use in an id. */
  key: string;
  /** "January 2027" */
  label: string;
  events: T[];
}

/**
 * Splits a list of events into months, by the day each one starts.
 * The order of the list is kept, so hand it in soonest first.
 */
export function groupByMonth<T extends EventDates>(events: readonly T[], locale: string): MonthGroup<T>[] {
  const monthName = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const groups: MonthGroup<T>[] = [];
  for (const event of events) {
    const key = event.startsOn.slice(0, 7);
    const current = groups.at(-1);
    if (current && current.key === key) {
      current.events.push(event);
    } else {
      groups.push({ key, label: monthName.format(dateOnly(event.startsOn)), events: [event] });
    }
  }
  return groups;
}

/**
 * Whole days from `today` until the event starts: 0 when it starts today
 * (or has already started), null when either date is not a real date.
 */
export function daysUntil(event: EventDates, today: string): number | null {
  const now = dayNumber(today);
  const start = dayNumber(event.startsOn);
  if (now === null || start === null) return null;
  return Math.max(0, start - now);
}
