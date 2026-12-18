import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import {
  describeMonths,
  isPastRetention,
  lastContactOf,
  retentionCutoff,
  retentionPeriodFrom,
} from "@/lib/admin/retention";

/** How long submissions are kept, read from the same sentence the privacy page shows. */

describe("reading the keeping period", () => {
  it("reads two years from the sentence in the config", () => {
    expect(retentionPeriodFrom(siteConfig.legal.submissionRetention)).toEqual({ months: 24, label: "two years" });
  });

  it("reads numbers and words, years and months", () => {
    expect(retentionPeriodFrom("12 months after our last email to you")).toEqual({ months: 12, label: "one year" });
    expect(retentionPeriodFrom("eighteen months")).toEqual({ months: 18, label: "18 months" });
    expect(retentionPeriodFrom("one year")).toEqual({ months: 12, label: "one year" });
    expect(retentionPeriodFrom("6 Months")).toEqual({ months: 6, label: "six months" });
  });

  it("skips vague words and uses the first period it can read", () => {
    expect(retentionPeriodFrom("many years, but at most 3 years")).toEqual({ months: 36, label: "three years" });
  });

  it("offers nothing when no period is named, or an unreasonable one", () => {
    expect(retentionPeriodFrom(null)).toBeNull();
    expect(retentionPeriodFrom("")).toBeNull();
    expect(retentionPeriodFrom("as long as we need it")).toBeNull();
    expect(retentionPeriodFrom("0 years")).toBeNull();
    expect(retentionPeriodFrom("30 years")).toBeNull();
  });

  it("describes a number of months in words", () => {
    expect(describeMonths(24)).toBe("two years");
    expect(describeMonths(1)).toBe("one month");
    expect(describeMonths(30)).toBe("30 months");
  });
});

describe("the cutoff", () => {
  it("is the same moment, the given number of calendar months earlier", () => {
    expect(retentionCutoff(new Date("2026-12-16T15:30:00.000Z"), 24).toISOString()).toBe("2024-12-16T15:30:00.000Z");
    expect(retentionCutoff(new Date("2026-03-15T00:00:00.000Z"), 6).toISOString()).toBe("2025-09-15T00:00:00.000Z");
  });

  it("moves a day the earlier month does not have back to that month's last day", () => {
    expect(retentionCutoff(new Date("2028-02-29T12:00:00.000Z"), 24).toISOString()).toBe("2026-02-28T12:00:00.000Z");
    expect(retentionCutoff(new Date("2026-05-31T08:00:00.000Z"), 3).toISOString()).toBe("2026-02-28T08:00:00.000Z");
  });
});

describe("last contact", () => {
  const cutoff = new Date("2024-12-16T00:00:00.000Z");

  it("is the later of sent and last changed", () => {
    expect(lastContactOf({ createdAt: "2023-01-01T00:00:00Z", updatedAt: "2025-06-01T00:00:00Z" }).toISOString()).toBe(
      "2025-06-01T00:00:00.000Z",
    );
    expect(lastContactOf({ createdAt: "2023-01-01T00:00:00Z" }).toISOString()).toBe("2023-01-01T00:00:00.000Z");
  });

  it("keeps anything sent or changed since the cutoff", () => {
    expect(isPastRetention({ createdAt: "2023-01-01T00:00:00Z", updatedAt: "2023-02-01T00:00:00Z" }, cutoff)).toBe(true);
    expect(isPastRetention({ createdAt: "2023-01-01T00:00:00Z", updatedAt: "2025-02-01T00:00:00Z" }, cutoff)).toBe(false);
    expect(isPastRetention({ createdAt: "2025-01-01T00:00:00Z" }, cutoff)).toBe(false);
    // Exactly at the cutoff is not yet past it.
    expect(isPastRetention({ createdAt: "2024-12-16T00:00:00.000Z" }, cutoff)).toBe(false);
  });

  it("keeps a row whose date cannot be read", () => {
    expect(isPastRetention({ createdAt: "not a date" }, cutoff)).toBe(false);
  });
});
