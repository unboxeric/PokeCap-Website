import { describe, expect, it } from "vitest";
import { EVENT_FIELDS, eventSchema, isRealDate } from "@/lib/admin/event-schema";
import { EVENT_LIMITS } from "@/lib/schedule/types";
import { columnLimit, hasLaterConstraintOn } from "../forms/database-limits";

/**
 * The schedule editor's validation (src/lib/admin/event-schema.ts), checked
 * against the CHECK constraints of vending_events as written in
 * supabase/migrations.
 */

const TABLE = "vending_events";

const good = {
  title: "Ottawa card show",
  starts_on: "2027-03-14",
  ends_on: "",
  hours: "10am to 4pm",
  venue: "Community Centre",
  city: "Ottawa",
  details: "Bring cards you would like an offer on.",
  link: "https://example.com/card-show",
  published: "on",
};

type Input = Partial<Record<(typeof EVENT_FIELDS)[number], string | undefined>>;

function parse(overrides: Input = {}) {
  return eventSchema.safeParse({ ...good, ...overrides });
}

/** The saved value, failing the test if the form was refused. */
function saved(overrides: Input = {}) {
  const result = parse(overrides);
  if (!result.success) throw new Error(`Expected the event to be accepted: ${JSON.stringify(result.error.issues)}`);
  return result.data;
}

/** The names of the fields with a problem, failing the test if the form was accepted. */
function problems(overrides: Input = {}): string[] {
  const result = parse(overrides);
  if (result.success) throw new Error(`Expected the event to be refused: ${JSON.stringify(result.data)}`);
  return [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
}

describe("a complete, ordinary event", () => {
  it("is accepted and handed back field for field", () => {
    expect(saved()).toEqual({
      title: "Ottawa card show",
      starts_on: "2027-03-14",
      ends_on: null,
      hours: "10am to 4pm",
      venue: "Community Centre",
      city: "Ottawa",
      details: "Bring cards you would like an offer on.",
      link: "https://example.com/card-show",
      published: true,
    });
  });

  it("needs only a name and a start date", () => {
    expect(saved({ hours: "", venue: "", city: "", details: "", link: "", ends_on: "", published: undefined })).toEqual(
      {
        title: "Ottawa card show",
        starts_on: "2027-03-14",
        ends_on: null,
        hours: null,
        venue: null,
        city: null,
        details: null,
        link: null,
        published: false,
      },
    );
  });

  it("drops anything the form never asked for, such as an id or a created date", () => {
    const result = eventSchema.safeParse({ ...good, id: "abc", created_at: "2020-01-01", admin: "true" });
    expect(result.success && Object.keys(result.data).sort()).toEqual([...EVENT_FIELDS].sort());
  });

  it("lists every field of the form exactly once", () => {
    expect(new Set(EVENT_FIELDS).size).toBe(EVENT_FIELDS.length);
    expect(Object.keys(saved()).sort()).toEqual([...EVENT_FIELDS].sort());
  });
});

describe("limits match the vending_events CHECK constraints", () => {
  const columns = ["title", "venue", "city", "hours", "details", "link"] as const;

  it.each(columns)("the %s limit is the one in the migration, and no later migration changes it", (column) => {
    expect(EVENT_LIMITS[column]).toBe(columnLimit(TABLE, column).max);
    expect(hasLaterConstraintOn(TABLE, column)).toBe(false);
  });

  it("requires a name, as the database does (between 1 and 120)", () => {
    expect(columnLimit(TABLE, "title").min).toBe(1);
    expect(problems({ title: "" })).toEqual(["title"]);
    expect(problems({ title: "   " })).toEqual(["title"]);
    expect(problems({ title: undefined })).toEqual(["title"]);
  });

  it.each(["title", "venue", "city", "hours"] as const)(
    "accepts a %s of exactly the longest length and refuses one character more",
    (field) => {
      const max = columnLimit(TABLE, field).max;
      expect(saved({ [field]: "a".repeat(max) })[field]).toHaveLength(max);
      expect(problems({ [field]: "a".repeat(max + 1) })).toEqual([field]);
    },
  );

  it("measures one-line answers after trimming, so stray spaces do not count", () => {
    const max = columnLimit(TABLE, "title").max;
    expect(saved({ title: `  ${"a".repeat(max)}  ` }).title).toHaveLength(max);
  });

  it("accepts details of exactly the longest length and refuses one character more", () => {
    const max = columnLimit(TABLE, "details").max;
    expect(saved({ details: "a".repeat(max) }).details).toHaveLength(max);
    expect(problems({ details: "a".repeat(max + 1) })).toEqual(["details"]);
  });

  it("counts a browser line break (CR LF) in details as the one character that is stored", () => {
    const max = columnLimit(TABLE, "details").max;
    const text = `${"a".repeat(max - 2)}\r\nb`;
    expect(saved({ details: text }).details).toBe(`${"a".repeat(max - 2)}\nb`);
  });

  it("accepts a link of exactly the longest length and refuses one character more", () => {
    const max = columnLimit(TABLE, "link").max;
    const prefix = "https://example.com/";
    const longest = prefix + "a".repeat(max - prefix.length);
    expect(saved({ link: longest }).link).toBe(longest);
    expect(problems({ link: `${longest}a` })).toEqual(["link"]);
  });

  it("never stores a link longer than the column, even when tidying the link makes it longer", () => {
    const max = columnLimit(TABLE, "link").max;
    // No "https://" typed: adding it would push the stored value over the limit.
    const bare = `example.com/${"a".repeat(max - "example.com/".length)}`;
    expect(bare).toHaveLength(max);
    expect(problems({ link: bare })).toEqual(["link"]);
    // A non-ASCII path grows when it is percent-encoded.
    const accented = `https://example.com/${"é".repeat(200)}`;
    expect(accented.length).toBeLessThanOrEqual(max);
    expect(problems({ link: accented })).toEqual(["link"]);
  });
});

describe("dates", () => {
  it.each(["2026-02-28", "2028-02-29", "2026-12-31", "2000-01-01", "2100-12-31"])("accepts the real day %s", (day) => {
    expect(isRealDate(day)).toBe(true);
    expect(saved({ starts_on: day }).starts_on).toBe(day);
  });

  it.each([
    ["30 February", "2026-02-30"],
    ["29 February in a year that is not a leap year", "2026-02-29"],
    ["31 April", "2026-04-31"],
    ["month 13", "2026-13-01"],
    ["month 0", "2026-00-10"],
    ["day 0", "2026-05-00"],
    ["a mistyped year", "0206-03-14"],
    ["a year far in the future", "2101-01-01"],
    ["day first", "14-03-2027"],
    ["slashes", "2027/03/14"],
    ["no leading zeros", "2027-3-14"],
    ["a date with a time", "2027-03-14T10:00"],
    ["words", "next Saturday"],
    ["a date with a second line", "2027-03-14\n2027-03-15"],
    ["a date with SQL after it", "2027-03-14'; drop table vending_events; --"],
  ])("refuses %s", (_what, value) => {
    expect(isRealDate(value)).toBe(false);
    expect(problems({ starts_on: value })).toEqual(["starts_on"]);
  });

  it("requires a start date", () => {
    expect(problems({ starts_on: "" })).toEqual(["starts_on"]);
    expect(problems({ starts_on: "  " })).toEqual(["starts_on"]);
    expect(problems({ starts_on: undefined })).toEqual(["starts_on"]);
  });

  it("trims spaces around a date", () => {
    expect(saved({ starts_on: " 2027-03-14 ", ends_on: " 2027-03-15 " })).toMatchObject({
      starts_on: "2027-03-14",
      ends_on: "2027-03-15",
    });
  });

  it("stores no end date for a one-day event: left empty, blank or not sent", () => {
    expect(saved({ ends_on: "" }).ends_on).toBeNull();
    expect(saved({ ends_on: "   " }).ends_on).toBeNull();
    expect(saved({ ends_on: undefined }).ends_on).toBeNull();
  });

  it("treats the same day twice as a one-day event", () => {
    expect(saved({ ends_on: "2027-03-14" }).ends_on).toBeNull();
  });

  it("keeps a later last day, including across a month and a year", () => {
    expect(saved({ ends_on: "2027-03-15" }).ends_on).toBe("2027-03-15");
    expect(saved({ starts_on: "2026-12-31", ends_on: "2027-01-01" }).ends_on).toBe("2027-01-01");
  });

  it("refuses a last day before the first day, as the database does", () => {
    expect(problems({ ends_on: "2027-03-13" })).toEqual(["ends_on"]);
    expect(problems({ starts_on: "2027-01-01", ends_on: "2026-12-31" })).toEqual(["ends_on"]);
  });

  it("refuses a last day that is not a real date", () => {
    expect(problems({ ends_on: "2027-02-30" })).toEqual(["ends_on"]);
  });

  it("reports a date mix-up together with the other slips, not only after they are fixed", () => {
    expect(problems({ title: "", ends_on: "2027-03-01", link: "http://example.com" }).sort()).toEqual([
      "ends_on",
      "link",
      "title",
    ]);
  });

  it("does not mistake a date with a stray line break after it for a real one", () => {
    expect(isRealDate("2027-03-14\n")).toBe(false);
  });

  it("gives one clear sentence for each date problem", () => {
    const messageFor = (overrides: Input) => {
      const result = parse(overrides);
      // The form shows the first message for a field.
      return result.success ? undefined : result.error.issues[0]?.message;
    };
    expect(messageFor({ starts_on: "" })).toBe("Choose the date the event starts.");
    expect(messageFor({ starts_on: "2026-02-30" })).toBe("Enter a real date, like 2027-03-14.");
    expect(messageFor({ ends_on: "2027-03-01" })).toBe("The last day cannot be before the first day.");
  });
});

describe("the link to the event's own page", () => {
  it.each([
    "https://example.com/card-show",
    "https://www.example.co.uk/events/2027?day=1#tickets",
    "https://sub.domain.example.com/",
  ])("accepts %s", (link) => {
    expect(saved({ link }).link).toBe(link);
  });

  it("adds https:// to a link pasted without it", () => {
    expect(saved({ link: "example.com/card-show" }).link).toBe("https://example.com/card-show");
  });

  it("trims spaces around the link", () => {
    expect(saved({ link: "  https://example.com/show  " }).link).toBe("https://example.com/show");
  });

  it("stores no link when the field is empty, blank or not sent", () => {
    expect(saved({ link: "" }).link).toBeNull();
    expect(saved({ link: "   " }).link).toBeNull();
    expect(saved({ link: undefined }).link).toBeNull();
  });

  it.each([
    ["plain http", "http://example.com/show"],
    ["a script address", "javascript:alert(1)"],
    ["a script address dressed up as a link", "javascript://example.com/%0Aalert(1)"],
    ["a script address in capitals", "JAVASCRIPT:alert(document.cookie)"],
    ["a data address", "data:text/html,<script>alert(1)</script>"],
    ["a data address with a domain-like tail", "data:text/html;base64,PHNjcmlwdD4=.example.com"],
    ["a vbscript address", "vbscript:msgbox(1)"],
    ["a file address", "file:///etc/passwd"],
    ["an ftp address", "ftp://example.com/file"],
    ["a mail address", "mailto:someone@example.com"],
    ["sign-in details in the address", "https://user:secret@example.com/"],
    ["a user name in the address", "https://example.com@evil.example/"],
    ["two links", "https://example.com https://evil.example"],
    ["a space in the middle", "https://exam ple.com/"],
    ["a tab in the middle", "https://example.com/\tshow"],
    ["a line break in the middle", "https://example.com/\nhttps://evil.example"],
    ["a script address hidden behind a line break", "java\nscript:alert(1)"],
    ["a hidden control character", "https://example.com/\u0000show"],
    ["a direction-override mark", "https://example.com/‮gnp.exe"],
    ["a machine name with no dot", "https://localhost/admin"],
    ["a bare IP address", "https://192.168.0.1/"],
    ["an IPv6 address", "https://[::1]/"],
    ["only the scheme", "https://"],
    ["words", "see the poster"],
  ])("refuses %s", (_what, link) => {
    expect(problems({ link })).toEqual(["link"]);
  });

  it("turns anything it does accept into a full https address with no sign-in details", () => {
    // Includes the protocol-relative trick: whatever comes out must be an ordinary https link.
    const tried = [
      "//example.com/show",
      "example.com",
      "HTTPS://EXAMPLE.COM/Show",
      "https:example.com",
      "example.com:443/show",
      "https://example.com\\@evil.example",
      "javascript.example.com",
    ];
    for (const link of tried) {
      const result = parse({ link });
      if (!result.success) continue;
      const stored = result.data.link;
      expect(stored, link).toMatch(/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?::\d+)?\//);
      const url = new URL(stored!);
      expect(url.protocol).toBe("https:");
      expect(url.username + url.password).toBe("");
      // The database insists on the same thing: link like 'https://%'.
      expect(stored!.startsWith("https://")).toBe(true);
    }
  });

  it("never lets a protocol-relative link point somewhere other than the site it names", () => {
    const result = parse({ link: "//example.com/show" });
    if (result.success) expect(new URL(result.data.link!).hostname).toBe("example.com");
  });
});

describe("one-line answers and details", () => {
  it("trims the name and stores it in composed form", () => {
    expect(saved({ title: "  Café card show  " }).title).toBe("Café card show");
  });

  it("stores empty optional answers as nothing rather than as empty text", () => {
    expect(saved({ hours: "  ", venue: "\t", city: "" })).toMatchObject({ hours: null, venue: null, city: null });
  });

  it.each(["title", "hours", "venue", "city"] as const)(
    "refuses a line break or hidden character inside the %s",
    (field) => {
      expect(problems({ [field]: "Card\nshow" })).toEqual([field]);
      expect(problems({ [field]: "Card\u0000show" })).toEqual([field]);
      expect(problems({ [field]: "Card‮show" })).toEqual([field]);
      expect(problems({ [field]: "Card show" })).toEqual([field]);
    },
  );

  it("keeps line breaks and tabs in the details, as plain line breaks", () => {
    expect(saved({ details: "Doors at 10.\r\n\r\n\tFree parking." }).details).toBe("Doors at 10.\n\n\tFree parking.");
  });

  it("refuses other control characters in the details", () => {
    expect(problems({ details: "Doors\u0000at 10" })).toEqual(["details"]);
    expect(problems({ details: "Doors\u001Bat 10" })).toEqual(["details"]);
  });

  it("keeps text that looks like HTML exactly as typed, to be shown as plain text", () => {
    const text = '<script>alert("hi")</script> & <b>bold</b>';
    expect(saved({ title: text, details: text })).toMatchObject({ title: text, details: text });
  });
});

describe("the publish tick box", () => {
  it.each([
    ["on", true],
    ["true", true],
    [undefined, false],
    ["", false],
    ["off", false],
    ["false", false],
    ["1", false],
    ["yes", false],
    ["ON", false],
  ])("reads %j as %j", (value, expected) => {
    expect(saved({ published: value }).published).toBe(expected);
  });

  it("stays a draft unless the box was ticked, so nothing goes public by accident", () => {
    const withoutTick: Record<string, string> = { ...good };
    delete withoutTick.published;
    const result = eventSchema.safeParse(withoutTick);
    expect(result.success && result.data.published).toBe(false);
  });
});

describe("values that are not text", () => {
  it.each(["title", "starts_on", "hours", "details", "link", "published"] as const)(
    "refuses a %s sent as a list or an object instead of text",
    (field) => {
      expect(eventSchema.safeParse({ ...good, [field]: ["a", "b"] }).success).toBe(false);
      expect(eventSchema.safeParse({ ...good, [field]: { toString: "x" } }).success).toBe(false);
    },
  );

  it("refuses something that is not a form at all", () => {
    expect(eventSchema.safeParse(null).success).toBe(false);
    expect(eventSchema.safeParse("title=x").success).toBe(false);
  });
});
