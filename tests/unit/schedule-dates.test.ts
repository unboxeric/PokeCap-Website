import { describe, expect, it } from "vitest";
import { dateOnly, formatEventDates, isUpcoming, lastDay, todayIn } from "@/lib/schedule/dates";

describe("todayIn", () => {
  it("gives the calendar date in the business time zone, not in UTC", () => {
    // 03:30 UTC on the 15th is still the evening of the 14th in Toronto.
    const now = new Date("2026-03-15T03:30:00Z");
    expect(todayIn("America/Toronto", now)).toBe("2026-03-14");
    expect(todayIn("UTC", now)).toBe("2026-03-15");
  });

  it("writes the date as YYYY-MM-DD with leading zeros", () => {
    expect(todayIn("UTC", new Date("2026-01-05T12:00:00Z"))).toBe("2026-01-05");
  });
});

describe("lastDay and isUpcoming", () => {
  const oneDay = { startsOn: "2026-03-14", endsOn: null };
  const weekend = { startsOn: "2026-03-14", endsOn: "2026-03-15" };

  it("uses the start date when an event lasts one day", () => {
    expect(lastDay(oneDay)).toBe("2026-03-14");
    expect(lastDay(weekend)).toBe("2026-03-15");
  });

  it("keeps an event on the schedule through its last day", () => {
    expect(isUpcoming(oneDay, "2026-03-13")).toBe(true);
    expect(isUpcoming(oneDay, "2026-03-14")).toBe(true);
    expect(isUpcoming(oneDay, "2026-03-15")).toBe(false);
    expect(isUpcoming(weekend, "2026-03-15")).toBe(true);
    expect(isUpcoming(weekend, "2026-03-16")).toBe(false);
  });
});

describe("formatEventDates", () => {
  it("writes a single day in full", () => {
    expect(formatEventDates({ startsOn: "2026-03-14", endsOn: null }, "en-CA")).toBe("Saturday, March 14, 2026");
  });

  it("treats an end date equal to the start as a single day", () => {
    expect(formatEventDates({ startsOn: "2026-03-14", endsOn: "2026-03-14" }, "en-CA")).toBe(
      "Saturday, March 14, 2026",
    );
  });

  it("writes a range that names both days and the year once", () => {
    expect(formatEventDates({ startsOn: "2026-03-14", endsOn: "2026-03-15" }, "en-CA")).toBe(
      "Saturday, March 14 to Sunday, March 15, 2026",
    );
  });

  it("names both years when a range crosses New Year", () => {
    expect(formatEventDates({ startsOn: "2026-12-31", endsOn: "2027-01-01" }, "en-CA")).toBe(
      "Thursday, December 31, 2026 to Friday, January 1, 2027",
    );
  });

  it("does not slip a day in any time zone", () => {
    expect(dateOnly("2026-03-14").toISOString()).toBe("2026-03-14T12:00:00.000Z");
  });
});
