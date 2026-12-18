/**
 * The numbers behind the "sell requests per week" chart on the admin
 * overview. Pure functions, no "server-only" import, so they can be unit
 * tested.
 *
 * A "week" here is seven days ending on a given day, and the newest week
 * ends today. That way every point covers the same number of days (a
 * calendar week that has only just started would always look like a slump).
 */

export const CHART_WEEKS = 12;

export interface WeekWindow {
  /** First and last day of the seven, as YYYY-MM-DD in the business time zone. */
  from: string;
  to: string;
}

export interface WeekPoint extends WeekWindow {
  count: number;
}

/** A calendar date moved by a number of days. */
export function addDays(date: string, days: number): string {
  const moved = new Date(`${date}T12:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}

/** The seven-day windows, oldest first, the last one ending on `today`. */
export function weekWindows(today: string, weeks: number = CHART_WEEKS): WeekWindow[] {
  const windows: WeekWindow[] = [];
  for (let index = weeks - 1; index >= 0; index -= 1) {
    const to = addDays(today, -7 * index);
    windows.push({ from: addDays(to, -6), to });
  }
  return windows;
}

/** How far a time zone is from UTC at a given moment, in milliseconds. */
function zoneOffsetMs(moment: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(moment);
  const part = (type: string) => Number(parts.find((entry) => entry.type === type)?.value);
  const asUtc = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
  return asUtc - Math.floor(moment.getTime() / 1000) * 1000;
}

/** The moment a calendar day begins in a time zone (midnight there), as a Date. */
export function startOfDayIn(date: string, timeZone: string): Date {
  const utcMidnight = new Date(`${date}T00:00:00Z`).getTime();
  // Two rounds, so a day on which the clocks change still lands on local midnight.
  let moment = utcMidnight - zoneOffsetMs(new Date(utcMidnight), timeZone);
  moment = utcMidnight - zoneOffsetMs(new Date(moment), timeZone);
  return new Date(moment);
}

/** The first and one-past-last moments of a window: [start, end). */
export function windowBounds(window: WeekWindow, timeZone: string): { start: Date; end: Date } {
  return { start: startOfDayIn(window.from, timeZone), end: startOfDayIn(addDays(window.to, 1), timeZone) };
}

/** Sorts ISO timestamps into the windows they fall in. Timestamps outside every window are ignored. */
export function countByWeek(
  timestamps: readonly string[],
  windows: readonly WeekWindow[],
  timeZone: string,
): WeekPoint[] {
  const bounds = windows.map((window) => windowBounds(window, timeZone));
  const counts = windows.map(() => 0);
  for (const timestamp of timestamps) {
    const time = new Date(timestamp).getTime();
    if (Number.isNaN(time)) continue;
    const index = bounds.findIndex((bound) => time >= bound.start.getTime() && time < bound.end.getTime());
    if (index >= 0) counts[index]! += 1;
  }
  return windows.map((window, index) => ({ ...window, count: counts[index]! }));
}

export interface WeeklySummary {
  total: number;
  /** The mean number per week, the chart's baseline. */
  average: number;
  above: number;
  below: number;
  /** The newest week. */
  latest: number;
}

export function summariseWeeks(points: readonly WeekPoint[]): WeeklySummary {
  const total = points.reduce((sum, point) => sum + point.count, 0);
  const average = points.length > 0 ? total / points.length : 0;
  return {
    total,
    average,
    above: points.filter((point) => point.count > average).length,
    below: points.filter((point) => point.count < average).length,
    latest: points.at(-1)?.count ?? 0,
  };
}

/** Which side of the average a week is on, in words. Never rely on the line colour alone. */
export function sideOfAverage(count: number, average: number): "above" | "below" | "level" {
  // A hair of tolerance, so a week exactly on a fractional average is not called above or below by rounding.
  if (Math.abs(count - average) < 1e-9) return "level";
  return count > average ? "above" : "below";
}

/** An average for reading: "3", "3.4". */
export function formatAverage(average: number): string {
  return (Math.round(average * 10) / 10).toLocaleString("en-US", { maximumFractionDigits: 1 });
}
