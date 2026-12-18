import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import {
  formatCount,
  formatDateSpan,
  formatDateTime,
  formatDay,
  formatEventDatesShort,
  formatShortDate,
} from "@/lib/admin/format";
import { groupEvents, isLive } from "@/lib/admin/schedule-groups";
import {
  CHART_WEEKS,
  addDays,
  countByWeek,
  formatAverage,
  sideOfAverage,
  startOfDayIn,
  summariseWeeks,
  weekWindows,
  windowBounds,
} from "@/lib/admin/weekly";
import type { AdminVendingEvent } from "@/lib/schedule/types";

/** Dates and numbers as the admin area writes them, the weekly chart, and the three schedule lists. */

const ZONE = "America/Toronto";

describe("dates and counts in the admin area", () => {
  it("is set up for the business: Canadian English, Ottawa's time zone", () => {
    // The expected strings below depend on these two settings.
    expect(siteConfig.formatLocale).toBe("en-CA");
    expect(siteConfig.timeZone).toBe(ZONE);
  });

  it("writes a timestamp in the business time zone, not in UTC", () => {
    expect(formatDateTime("2026-12-15T15:15:00Z")).toBe("Dec 15, 2026, 10:15 a.m.");
  });

  it("puts a late-evening submission on the day it arrived in Ottawa, summer and winter", () => {
    // 03:30 UTC on 1 July is 23:30 on 30 June in Ottawa (daylight time, UTC-4).
    expect(formatDateTime("2026-07-01T03:30:00Z")).toBe("Jun 30, 2026, 11:30 p.m.");
    expect(formatDay("2026-07-01T03:30:00Z")).toBe("Jun 30, 2026");
    // 04:30 UTC on 15 December is 23:30 on 14 December in Ottawa (standard time, UTC-5).
    expect(formatDay("2026-12-15T04:30:00Z")).toBe("Dec 14, 2026");
    expect(formatDay("2026-12-15T05:00:00Z")).toBe("Dec 15, 2026");
  });

  it("shows nothing for a timestamp that cannot be read, rather than 'Invalid Date'", () => {
    for (const value of ["", "nope", "2026-13-45T99:00:00Z"]) {
      expect(formatDateTime(value)).toBe("");
      expect(formatDay(value)).toBe("");
    }
  });

  it("writes a calendar date without shifting it by a day", () => {
    expect(formatShortDate("2026-12-09")).toBe("Dec 9");
    expect(formatShortDate("2026-01-01")).toBe("Jan 1");
    expect(formatShortDate("2026-12-31")).toBe("Dec 31");
  });

  it("names the month once when a span stays inside it, and twice when it does not", () => {
    expect(formatDateSpan("2026-12-09", "2026-12-15")).toBe("Dec 9 to 15");
    expect(formatDateSpan("2026-11-28", "2026-12-04")).toBe("Nov 28 to Dec 4");
    expect(formatDateSpan("2026-12-28", "2027-01-03")).toBe("Dec 28 to Jan 3");
  });

  it("does not treat the same month of two different years as one month", () => {
    expect(formatDateSpan("2026-12-28", "2027-12-03")).toBe("Dec 28 to Dec 3");
  });

  it("groups thousands in a count", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(999)).toBe("999");
    expect(formatCount(1284)).toBe("1,284");
    expect(formatCount(1000000)).toBe("1,000,000");
  });

  it("writes a one-day event with its weekday", () => {
    expect(formatEventDatesShort({ startsOn: "2026-03-14", endsOn: null })).toBe("Sat, Mar 14, 2026");
    expect(formatEventDatesShort({ startsOn: "2026-03-14", endsOn: "2026-03-14" })).toBe("Sat, Mar 14, 2026");
  });

  it("writes an event of several days as a range that names both days", () => {
    const weekend = formatEventDatesShort({ startsOn: "2026-03-14", endsOn: "2026-03-15" });
    expect(weekend).toMatch(/^Mar 14\s?–\s?15, 2026$/);
    const newYear = formatEventDatesShort({ startsOn: "2026-12-31", endsOn: "2027-01-01" });
    expect(newYear).toContain("Dec 31, 2026");
    expect(newYear).toContain("Jan 1, 2027");
  });
});

describe("moving a calendar date", () => {
  it("steps over month ends, year ends and leap days", () => {
    expect(addDays("2026-12-15", 0)).toBe("2026-12-15");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(addDays("2026-12-15", -84)).toBe("2026-09-22");
  });

  it("does not lose or gain a day when the clocks change", () => {
    expect(addDays("2026-03-07", 1)).toBe("2026-03-08");
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
    expect(addDays("2026-11-01", 1)).toBe("2026-11-02");
  });
});

describe("the weeks of the chart", () => {
  const today = "2026-12-15";

  it("shows twelve weeks unless asked otherwise, oldest first, the newest ending today", () => {
    const windows = weekWindows(today);
    expect(CHART_WEEKS).toBe(12);
    expect(windows).toHaveLength(12);
    expect(windows.at(-1)).toEqual({ from: "2026-12-09", to: "2026-12-15" });
    expect(windows[0]).toEqual({ from: "2026-09-23", to: "2026-09-29" });
  });

  it("makes every week exactly seven days, with no gap and no overlap between neighbours", () => {
    const windows = weekWindows(today, 20);
    for (const [index, window] of windows.entries()) {
      expect(addDays(window.from, 6)).toBe(window.to);
      if (index > 0) expect(addDays(windows[index - 1]!.to, 1)).toBe(window.from);
    }
  });

  it("gives as many weeks as asked for", () => {
    expect(weekWindows(today, 1)).toEqual([{ from: "2026-12-09", to: "2026-12-15" }]);
    expect(weekWindows(today, 0)).toEqual([]);
  });

  it("starts a day at midnight in the business time zone, summer and winter", () => {
    expect(startOfDayIn("2026-12-15", ZONE).toISOString()).toBe("2026-12-15T05:00:00.000Z");
    expect(startOfDayIn("2026-07-01", ZONE).toISOString()).toBe("2026-07-01T04:00:00.000Z");
    expect(startOfDayIn("2026-12-15", "UTC").toISOString()).toBe("2026-12-15T00:00:00.000Z");
    // East of UTC, the day starts on the previous UTC date.
    expect(startOfDayIn("2026-12-15", "Pacific/Auckland").toISOString()).toBe("2026-12-14T11:00:00.000Z");
  });

  it("still lands on local midnight on the days the clocks change", () => {
    // Spring forward on 8 March 2026: midnight is still standard time, the next midnight is daylight time.
    expect(startOfDayIn("2026-03-08", ZONE).toISOString()).toBe("2026-03-08T05:00:00.000Z");
    expect(startOfDayIn("2026-03-09", ZONE).toISOString()).toBe("2026-03-09T04:00:00.000Z");
    // Fall back on 1 November 2026.
    expect(startOfDayIn("2026-11-01", ZONE).toISOString()).toBe("2026-11-01T04:00:00.000Z");
    expect(startOfDayIn("2026-11-02", ZONE).toISOString()).toBe("2026-11-02T05:00:00.000Z");
  });

  it("covers a window from its first midnight up to, but not including, the midnight after its last day", () => {
    const { start, end } = windowBounds({ from: "2026-12-09", to: "2026-12-15" }, ZONE);
    expect(start.toISOString()).toBe("2026-12-09T05:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-16T05:00:00.000Z");
  });

  it("makes the week with a clock change an hour shorter or longer, never a day off", () => {
    const hours = (window: { from: string; to: string }) => {
      const { start, end } = windowBounds(window, ZONE);
      return (end.getTime() - start.getTime()) / 3_600_000;
    };
    expect(hours({ from: "2026-03-04", to: "2026-03-10" })).toBe(7 * 24 - 1);
    expect(hours({ from: "2026-10-28", to: "2026-11-03" })).toBe(7 * 24 + 1);
    expect(hours({ from: "2026-12-09", to: "2026-12-15" })).toBe(7 * 24);
  });
});

describe("counting sell requests per week", () => {
  const today = "2026-12-15";
  const windows = weekWindows(today);

  it("has a point for every week, including the weeks in which nothing arrived", () => {
    const points = countByWeek([], windows, ZONE);
    expect(points).toHaveLength(12);
    expect(points.every((point) => point.count === 0)).toBe(true);
    expect(points.map(({ from, to }) => ({ from, to }))).toEqual(windows);
  });

  it("keeps empty weeks between busy ones, so the line does not skip them", () => {
    const points = countByWeek(["2026-12-15T15:00:00Z", "2026-11-30T15:00:00Z"], windows, ZONE);
    expect(points.map((point) => point.count)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1]);
  });

  it("puts a late-evening request in the week of its Ottawa day, not its UTC day", () => {
    // 04:30 UTC on 9 December is 23:30 on 8 December in Ottawa: the last minutes of the week before.
    const points = countByWeek(["2026-12-09T04:30:00Z"], windows, ZONE);
    expect(points.at(-2)).toEqual({ from: "2026-12-02", to: "2026-12-08", count: 1 });
    expect(points.at(-1)?.count).toBe(0);
    // The same moment counted in UTC belongs to the newest week.
    expect(countByWeek(["2026-12-09T04:30:00Z"], windows, "UTC").at(-1)?.count).toBe(1);
  });

  it("counts the first instant of a week in that week and the instant before it in the week before", () => {
    const points = countByWeek(["2026-12-09T05:00:00.000Z", "2026-12-09T04:59:59.999Z"], windows, ZONE);
    expect(points.at(-1)?.count).toBe(1);
    expect(points.at(-2)?.count).toBe(1);
  });

  it("counts everything up to the end of today, and nothing from tomorrow", () => {
    const points = countByWeek(["2026-12-16T04:59:59Z", "2026-12-16T05:00:00Z"], windows, ZONE);
    expect(points.at(-1)?.count).toBe(1);
    expect(summariseWeeks(points).total).toBe(1);
  });

  it("ignores requests older than the chart and timestamps that cannot be read", () => {
    const points = countByWeek(["2026-09-23T03:59:59Z", "2020-01-01T00:00:00Z", "not a date", ""], windows, ZONE);
    expect(summariseWeeks(points).total).toBe(0);
  });

  it("counts each request once, however the timestamp is written", () => {
    const sameMoment = ["2026-12-10T15:00:00Z", "2026-12-10T10:00:00-05:00", "2026-12-10T15:00:00.000+00:00"];
    expect(countByWeek(sameMoment, windows, ZONE).at(-1)?.count).toBe(3);
  });

  it("does not change the list of weeks it was given", () => {
    const before = JSON.stringify(windows);
    countByWeek(["2026-12-10T15:00:00Z"], windows, ZONE);
    expect(JSON.stringify(windows)).toBe(before);
  });
});

describe("the chart's baseline average", () => {
  const points = (counts: number[]) => counts.map((count, index) => ({ from: `w${index}`, to: `w${index}`, count }));

  it("is the mean per week, counting the empty weeks too", () => {
    const summary = summariseWeeks(points([0, 0, 6, 0]));
    expect(summary).toEqual({ total: 6, average: 1.5, above: 1, below: 3, latest: 0 });
  });

  it("says how many weeks sit above and below it, and what the newest week was", () => {
    expect(summariseWeeks(points([1, 2, 0, 3, 2, 4, 1, 3, 5, 2, 4, 3]))).toEqual({
      total: 30,
      average: 2.5,
      above: 6,
      below: 6,
      latest: 3,
    });
  });

  it("calls no week above or below when every week is the same", () => {
    expect(summariseWeeks(points([2, 2, 2]))).toMatchObject({ average: 2, above: 0, below: 0 });
  });

  it("is zero, not 'not a number', when there are no weeks or no requests", () => {
    expect(summariseWeeks([])).toEqual({ total: 0, average: 0, above: 0, below: 0, latest: 0 });
    expect(summariseWeeks(points([0, 0, 0])).average).toBe(0);
  });

  it("puts a week into words: above, below or level with the average", () => {
    expect(sideOfAverage(3, 2.5)).toBe("above");
    expect(sideOfAverage(2, 2.5)).toBe("below");
    expect(sideOfAverage(2, 2)).toBe("level");
    expect(sideOfAverage(0, 0)).toBe("level");
  });

  it("calls a week level when only rounding separates it from a fractional average", () => {
    // 0.1 + 0.2 is not exactly 0.3 in floating point.
    expect(sideOfAverage(0.3, 0.1 + 0.2)).toBe("level");
  });

  it("writes the average with at most one decimal", () => {
    expect(formatAverage(0)).toBe("0");
    expect(formatAverage(3)).toBe("3");
    expect(formatAverage(2.5)).toBe("2.5");
    expect(formatAverage(3.44)).toBe("3.4");
    expect(formatAverage(3.96)).toBe("4");
    expect(formatAverage(1 / 3)).toBe("0.3");
    expect(formatAverage(1234.5)).toBe("1,234.5");
  });
});

describe("the three lists on the admin schedule page", () => {
  const today = "2026-12-15";
  const event = (
    id: string,
    startsOn: string,
    endsOn: string | null,
    published: boolean,
  ): AdminVendingEvent => ({
    id,
    title: id,
    venue: null,
    city: null,
    startsOn,
    endsOn,
    hours: null,
    details: null,
    link: null,
    published,
  });

  const events = [
    event("later", "2027-02-01", null, true),
    event("today", "2026-12-15", null, true),
    event("running", "2026-12-13", "2026-12-16", true),
    event("ends-today", "2026-12-12", "2026-12-15", true),
    event("yesterday", "2026-12-14", null, true),
    event("ended-yesterday", "2026-12-01", "2026-12-14", true),
    event("long-ago", "2026-01-10", null, true),
    event("draft-future", "2027-01-05", null, false),
    event("draft-past", "2026-06-01", null, false),
    event("draft-today", "2026-12-15", null, false),
  ];
  const ids = (list: AdminVendingEvent[]) => list.map((entry) => entry.id);

  it("lists what visitors see: published and not finished, soonest first", () => {
    expect(ids(groupEvents(events, today).upcoming)).toEqual(["ends-today", "running", "today", "later"]);
  });

  it("keeps an event upcoming through its last day and moves it to the past the day after", () => {
    const one = [event("show", "2026-12-14", "2026-12-15", true)];
    expect(ids(groupEvents(one, "2026-12-15").upcoming)).toEqual(["show"]);
    expect(ids(groupEvents(one, "2026-12-16").upcoming)).toEqual([]);
    expect(ids(groupEvents(one, "2026-12-16").past)).toEqual(["show"]);
  });

  it("lists every draft, whatever its date, soonest first", () => {
    expect(ids(groupEvents(events, today).drafts)).toEqual(["draft-past", "draft-today", "draft-future"]);
  });

  it("lists finished events most recent first, judged by their last day", () => {
    expect(ids(groupEvents(events, today).past)).toEqual(["yesterday", "ended-yesterday", "long-ago"]);
    // A long event that ended recently comes before a short one that ended earlier.
    const two = [event("short", "2026-12-10", null, true), event("long", "2026-11-01", "2026-12-12", true)];
    expect(ids(groupEvents(two, today).past)).toEqual(["long", "short"]);
  });

  it("puts every event in exactly one list, and never a draft among the public ones", () => {
    const groups = groupEvents(events, today);
    const all = [...groups.upcoming, ...groups.drafts, ...groups.past];
    expect(ids(all).sort()).toEqual(ids(events).sort());
    expect(groups.upcoming.every((entry) => entry.published)).toBe(true);
    expect(groups.past.every((entry) => entry.published)).toBe(true);
    expect(groups.drafts.some((entry) => entry.published)).toBe(false);
  });

  it("leaves the list it was given in its original order", () => {
    const before = ids(events);
    groupEvents(events, today);
    expect(ids(events)).toEqual(before);
  });

  it("gives three empty lists for an empty schedule", () => {
    expect(groupEvents([], today)).toEqual({ upcoming: [], drafts: [], past: [] });
  });

  it("says an entry is live only when it is both published and not finished", () => {
    expect(isLive({ published: true, startsOn: "2026-12-15", endsOn: null }, today)).toBe(true);
    expect(isLive({ published: true, startsOn: "2026-12-10", endsOn: "2026-12-15" }, today)).toBe(true);
    expect(isLive({ published: false, startsOn: "2027-01-01", endsOn: null }, today)).toBe(false);
    expect(isLive({ published: true, startsOn: "2026-12-14", endsOn: null }, today)).toBe(false);
  });
});
