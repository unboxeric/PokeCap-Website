import { siteConfig } from "@/config/site";
import { dateOnly } from "@/lib/schedule/dates";

/**
 * Dates and counts as the admin area writes them. Pure functions; the locale
 * and the time zone come from src/config/site.ts.
 */

/** "Dec 15, 2026, 10:15 a.m." in the business time zone, from an ISO timestamp. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(siteConfig.formatLocale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: siteConfig.timeZone,
  }).format(date);
}

/** "Dec 15, 2026" in the business time zone, from an ISO timestamp. */
export function formatDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(siteConfig.formatLocale, {
    dateStyle: "medium",
    timeZone: siteConfig.timeZone,
  }).format(date);
}

/** "Dec 9" from a calendar date (YYYY-MM-DD). */
export function formatShortDate(date: string): string {
  return new Intl.DateTimeFormat(siteConfig.formatLocale, { month: "short", day: "numeric", timeZone: "UTC" }).format(
    dateOnly(date),
  );
}

/** "Dec 9 to 15" or "Nov 28 to Dec 4" from two calendar dates. */
export function formatDateSpan(from: string, to: string): string {
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  const end = sameMonth
    ? new Intl.DateTimeFormat(siteConfig.formatLocale, { day: "numeric", timeZone: "UTC" }).format(dateOnly(to))
    : formatShortDate(to);
  return `${formatShortDate(from)} to ${end}`;
}

/** 1284 becomes "1,284". */
export function formatCount(value: number): string {
  return value.toLocaleString(siteConfig.formatLocale);
}

/** "Sat, Mar 14, 2026", or "Mar 14 – 15, 2026" for more than one day: an event's dates, short enough for a table. */
export function formatEventDatesShort(event: { startsOn: string; endsOn: string | null }): string {
  const short = new Intl.DateTimeFormat(siteConfig.formatLocale, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  if (!event.endsOn || event.endsOn === event.startsOn) return short.format(dateOnly(event.startsOn));
  // A range leaves the weekdays out, which keeps it about as long as a single day.
  return new Intl.DateTimeFormat(siteConfig.formatLocale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).formatRange(dateOnly(event.startsOn), dateOnly(event.endsOn));
}
