import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MAX_OFFER_CENTS, centsToDollarsInput, dollarsToCents } from "@/lib/admin/money";
import {
  ADMIN_LIMITS,
  SELL_RECORD_FIELDS,
  idSchema,
  isRowId,
  messageStatusSchema,
  sellRecordSchema,
} from "@/lib/admin/schemas";
import {
  MESSAGE_STATUSES,
  MESSAGE_STATUS_INFO,
  SUBMISSION_STATUSES,
  SUBMISSION_STATUS_INFO,
  isMessageStatus,
  isSubmissionStatus,
  messageStatusLabel,
  submissionStatusLabel,
} from "@/lib/admin/statuses";

/**
 * The smaller admin forms: which row, which status, the owner's offer amount
 * and private notes. Statuses and limits are compared with the SQL in
 * supabase/migrations, which is the truth.
 */

const MIGRATIONS = join(process.cwd(), "supabase", "migrations");
const sql = readdirSync(MIGRATIONS)
  .filter((file) => file.endsWith(".sql"))
  .sort()
  .map((file) => readFileSync(join(MIGRATIONS, file), "utf8"))
  .join("\n");

/** The values of `create type public.<name> as enum (...)`, in order. */
function sqlEnum(name: string): string[] {
  const match = new RegExp(`create type public\\.${name} as enum \\(([^)]*)\\)`).exec(sql);
  if (!match) throw new Error(`No enum public.${name} in supabase/migrations`);
  return [...match[1]!.matchAll(/'([^']*)'/g)].map((value) => value[1]!);
}

const ok = (cents: number | null) => ({ ok: true, cents });
const UUID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

describe("statuses match the database enums", () => {
  it("offers exactly the sell request steps the database knows, in the same order", () => {
    expect([...SUBMISSION_STATUSES]).toEqual(sqlEnum("submission_status"));
  });

  it("offers exactly the message steps the database knows, in the same order", () => {
    expect([...MESSAGE_STATUSES]).toEqual(sqlEnum("message_status"));
  });

  it("no later migration adds, renames or removes a status", () => {
    expect(sql).not.toMatch(/alter type public\.(submission_status|message_status)/);
    expect(sql).not.toMatch(/drop type (if exists )?public\.(submission_status|message_status)/);
  });

  it("has words and a hint for every status", () => {
    for (const status of SUBMISSION_STATUSES) {
      expect(SUBMISSION_STATUS_INFO[status].label).not.toBe("");
      expect(SUBMISSION_STATUS_INFO[status].hint).not.toBe("");
    }
    for (const status of MESSAGE_STATUSES) {
      expect(MESSAGE_STATUS_INFO[status].label).not.toBe("");
      expect(MESSAGE_STATUS_INFO[status].hint).not.toBe("");
    }
    expect(Object.keys(SUBMISSION_STATUS_INFO).sort()).toEqual([...SUBMISSION_STATUSES].sort());
    expect(Object.keys(MESSAGE_STATUS_INFO).sort()).toEqual([...MESSAGE_STATUSES].sort());
  });

  it("reads a stored status back as words, and shows an unknown one as it is stored", () => {
    expect(submissionStatusLabel("offer_sent")).toBe("Offer sent");
    expect(messageStatusLabel("archived")).toBe("Archived");
    expect(submissionStatusLabel("quote_sent")).toBe("quote_sent");
    expect(messageStatusLabel("spam")).toBe("spam");
  });

  it("does not mistake a status of one list for the other, or a non-text value for a status", () => {
    expect(isSubmissionStatus("reviewing")).toBe(true);
    expect(isSubmissionStatus("read")).toBe(false);
    expect(isMessageStatus("read")).toBe(true);
    expect(isMessageStatus("reviewing")).toBe(false);
    for (const value of [null, undefined, 0, ["new"], { status: "new" }, "New", " new", "toString", "__proto__"]) {
      expect(isSubmissionStatus(value)).toBe(false);
      expect(isMessageStatus(value)).toBe(false);
    }
  });
});

describe("row ids", () => {
  it("accepts a uuid, in either letter case", () => {
    expect(isRowId(UUID)).toBe(true);
    expect(isRowId(UUID.toUpperCase())).toBe(true);
    expect(idSchema.parse(UUID)).toBe(UUID);
  });

  it.each([
    ["nothing", ""],
    ["a number", "42"],
    ["a uuid with spaces around it", ` ${UUID} `],
    ["a uuid without dashes", UUID.replace(/-/g, "")],
    ["a uuid that is one character short", UUID.slice(0, -1)],
    ["a uuid with a letter that is not hexadecimal", UUID.replace("a0", "g0")],
    ["a uuid in braces", `{${UUID}}`],
    ["a uuid followed by SQL", `${UUID}' or '1'='1`],
    ["a uuid followed by a filter", `${UUID},status.eq.new`],
    ["a uuid followed by a line break", `${UUID}\n`],
    ["a path", "../../etc/passwd"],
    ["a wildcard", "*"],
  ])("refuses %s", (_what, value) => {
    expect(isRowId(value)).toBe(false);
  });

  it.each([null, undefined, 7, [UUID], { id: UUID }, new File(["x"], "x.txt")])(
    "refuses a value that is not text (%#)",
    (value) => {
      expect(isRowId(value)).toBe(false);
    },
  );

  it("says the entry could not be found rather than explaining uuids", () => {
    const result = idSchema.safeParse("nope");
    expect(result.success ? "" : result.error.issues[0]?.message).toBe("That entry could not be found.");
  });
});

describe("the offer amount: dollars typed, cents stored", () => {
  it.each([
    ["250", 25000],
    ["249.50", 24950],
    ["249.5", 24950],
    ["19.99", 1999],
    ["0.01", 1],
    ["0.10", 10],
    ["0.1", 10],
    ["1,250", 125000],
    ["$1,250.50", 125050],
    [" 1 250 ", 125000],
    ["1,000,000", 100000000],
    ["007", 700],
  ])("reads %j as %d cents", (typed, cents) => {
    expect(dollarsToCents(typed)).toEqual(ok(cents));
  });

  it("has no floating point slips: amounts that trip up 0.1 + 0.2 arithmetic come out exact", () => {
    expect(dollarsToCents("0.07")).toEqual(ok(7));
    expect(dollarsToCents("1.15")).toEqual(ok(115));
    expect(dollarsToCents("4.35")).toEqual(ok(435));
    expect(dollarsToCents("8.95")).toEqual(ok(895));
    expect(dollarsToCents("1005.10")).toEqual(ok(100510));
    expect(dollarsToCents("9999999.99")).toEqual(ok(999999999));
  });

  it("reads an empty or blank answer as 'no offer recorded'", () => {
    expect(dollarsToCents("")).toEqual(ok(null));
    expect(dollarsToCents("   ")).toEqual(ok(null));
    expect(dollarsToCents("$")).toEqual(ok(null));
  });

  it("keeps zero as a real answer, different from no answer", () => {
    expect(dollarsToCents("0")).toEqual(ok(0));
    expect(dollarsToCents("0.00")).toEqual(ok(0));
    expect(dollarsToCents("$0")).toEqual(ok(0));
  });

  it.each([
    ["a fraction of a cent", "0.005"],
    ["three decimal places", "1.999"],
    ["scientific notation", "1e3"],
    ["a negative amount", "-5"],
    ["a negative amount after the dollar sign", "$-5"],
    ["a plus sign", "+5"],
    ["hexadecimal", "0x10"],
    ["Infinity", "Infinity"],
    ["not a number", "NaN"],
    ["words", "about fifty"],
    ["a range", "100-200"],
    ["two dollar signs", "$$5"],
    ["a dollar sign at the end", "5$"],
    ["a currency code", "CAD 50"],
    ["nothing before the point", ".50"],
    ["nothing after the point", "5."],
    ["two points", "1.2.3"],
    ["an underscore separator", "1_000"],
    ["full-width digits", "１２"],
    ["Arabic-Indic digits", "٣"],
    ["a percentage", "50%"],
  ])("refuses %s", (_what, typed) => {
    const result = dollarsToCents(typed);
    expect(result.ok).toBe(false);
    expect(result).toHaveProperty("message", "Enter an amount in dollars, like 250 or 249.50.");
  });

  it("accepts the largest amount exactly and refuses one cent more", () => {
    expect(dollarsToCents("10000000")).toEqual(ok(MAX_OFFER_CENTS));
    expect(dollarsToCents("10,000,000.00")).toEqual(ok(MAX_OFFER_CENTS));
    expect(dollarsToCents("10000000.01")).toEqual({ ok: false, message: "Enter an amount of 10,000,000 or less." });
  });

  it("refuses huge amounts instead of overflowing the database's 32-bit integer", () => {
    const INT4_MAX = 2_147_483_647;
    expect(MAX_OFFER_CENTS).toBeLessThanOrEqual(INT4_MAX);
    for (const typed of ["21474836.48", "999999999", "9999999999", "9".repeat(40), "1" + "0".repeat(400)]) {
      const result = dollarsToCents(typed);
      expect(result.ok, typed).toBe(false);
    }
  });

  it("never produces a negative, fractional or oversized number of cents, whatever is typed", () => {
    const tried = ["0", "1", "1.5", "99.99", "-0", "-0.00", "1e-7", "1/3", "0.1 + 0.2", "10000000", "5,5,5", "٥٠"];
    for (const typed of tried) {
      const result = dollarsToCents(typed);
      if (!result.ok || result.cents === null) continue;
      expect(Number.isInteger(result.cents), typed).toBe(true);
      expect(result.cents, typed).toBeGreaterThanOrEqual(0);
      expect(result.cents, typed).toBeLessThanOrEqual(MAX_OFFER_CENTS);
    }
  });

  // A comma used as the decimal mark ("249,50", common in Canadian French) used to be read as a thousands
  // separator, so $249.50 was silently recorded as $24,950.00. It is refused instead.
  it("does not turn a comma decimal into an amount a hundred times larger", () => {
    const result = dollarsToCents("249,50");
    expect(result.ok && result.cents === 2495000).toBe(false);
  });

  // The same slip, one digit after the comma: "1,5" used to be saved as $15.00.
  it("does not read '1,5' as fifteen dollars", () => {
    const result = dollarsToCents("1,5");
    expect(result.ok && result.cents === 1500).toBe(false);
  });

  it.each(["249,50", "1,5", "$249,50", "1 250,50", "1.250,50", "12,345,67", ",50"])(
    "refuses the decimal comma in %j and says to use a point",
    (typed) => {
      expect(dollarsToCents(typed)).toEqual({ ok: false, message: "Use a point for the cents, like 249.50." });
    },
  );

  it.each(["1,2345", "12,34,567", "1,,250", "250,", ",250", "1,250,5000"])(
    "refuses commas that do not group thousands, as in %j",
    (typed) => {
      expect(dollarsToCents(typed)).toEqual({ ok: false, message: "Enter an amount in dollars, like 250 or 249.50." });
    },
  );

  it.each([
    ["1,000.5", 100050],
    ["$12,345.67", 1234567],
    ["1, 250", 125000],
  ])("still reads %j, where the commas group thousands, as %d cents", (typed, cents) => {
    expect(dollarsToCents(typed)).toEqual(ok(cents));
  });
});

describe("putting a stored offer back into the amount field", () => {
  it.each([
    [0, "0"],
    [5, "0.05"],
    [50, "0.50"],
    [1999, "19.99"],
    [25000, "250"],
    [125050, "1250.50"],
    [MAX_OFFER_CENTS, "10000000"],
  ])("writes %d cents as %j", (cents, text) => {
    expect(centsToDollarsInput(cents)).toBe(text);
  });

  it("leaves the field empty when there is no offer, or the stored value makes no sense", () => {
    for (const value of [null, undefined, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(centsToDollarsInput(value)).toBe("");
    }
  });

  it("round-trips: what is shown in the field saves back to the same cents", () => {
    for (const cents of [0, 1, 9, 10, 99, 100, 101, 1999, 24950, 100510, 999999999, MAX_OFFER_CENTS]) {
      expect(dollarsToCents(centsToDollarsInput(cents))).toEqual(ok(cents));
    }
  });
});

describe("the 'your records' form on a sell request", () => {
  const record = { status: "offer_sent", offer: "249.50", admin_notes: "Called on Tuesday." };

  it("accepts a filled-in form: status as chosen, offer in cents, notes as typed", () => {
    expect(sellRecordSchema.parse(record)).toEqual({
      status: "offer_sent",
      offer: 24950,
      admin_notes: "Called on Tuesday.",
    });
  });

  it("stores an empty offer and empty notes as nothing", () => {
    expect(sellRecordSchema.parse({ status: "new", offer: "", admin_notes: "  " })).toEqual({
      status: "new",
      offer: null,
      admin_notes: null,
    });
    expect(sellRecordSchema.parse({ status: "new" })).toEqual({ status: "new", offer: null, admin_notes: null });
  });

  it("has exactly the three fields of the form, and drops anything else that is sent", () => {
    const parsed = sellRecordSchema.parse({ ...record, id: UUID, email: "x@example.com", offer_cents: "1" });
    expect(Object.keys(parsed).sort()).toEqual([...SELL_RECORD_FIELDS].sort());
  });

  it.each([...sqlEnum("submission_status")])("accepts the status %s", (status) => {
    expect(sellRecordSchema.safeParse({ ...record, status }).success).toBe(true);
  });

  it.each([
    ["nothing", ""],
    ["a status that is not on the list", "paid"],
    ["a message status", "read"],
    ["the archived buy-request status", "quote_sent"],
    ["the label instead of the key", "Offer sent"],
    ["a different letter case", "NEW"],
    ["a status with a space after it", "new "],
    ["two statuses", "new,reviewing"],
  ])("refuses %s as a status, with a plain sentence", (_what, status) => {
    const result = sellRecordSchema.safeParse({ ...record, status });
    expect(result.success).toBe(false);
    expect(result.success ? "" : result.error.issues[0]?.message).toBe("Choose a status from the list.");
    expect(result.success ? [] : result.error.issues[0]?.path).toEqual(["status"]);
  });

  it("refuses a missing status", () => {
    expect(sellRecordSchema.safeParse({ offer: "1", admin_notes: "" }).success).toBe(false);
  });

  it("reports a bad amount against the offer field, in the wording of the money rules", () => {
    const result = sellRecordSchema.safeParse({ ...record, offer: "-5" });
    expect(result.success ? [] : result.error.issues.map((issue) => [issue.path.join("."), issue.message])).toEqual([
      ["offer", "Enter an amount in dollars, like 250 or 249.50."],
    ]);
    const tooMuch = sellRecordSchema.safeParse({ ...record, offer: "10000000.01" });
    expect(tooMuch.success ? "" : tooMuch.error.issues[0]?.message).toBe("Enter an amount of 10,000,000 or less.");
  });

  it("never stores a negative offer, which the database would refuse (offer_cents >= 0)", () => {
    expect(sql).toMatch(/offer_cents integer check \(offer_cents is null or offer_cents >= 0\)/);
    for (const offer of ["-1", "-0.01", "(5)", "−5"]) {
      expect(sellRecordSchema.safeParse({ ...record, offer }).success, offer).toBe(false);
    }
  });

  it("limits notes to what the database stores: exactly the longest length passes, one more does not", () => {
    const match = /sell_submissions_admin_notes_length check \(admin_notes is null or char_length\(admin_notes\) <= (\d+)\)/.exec(
      sql,
    );
    expect(match).not.toBeNull();
    const max = Number(match![1]);
    expect(ADMIN_LIMITS.notes).toBe(max);

    expect(sellRecordSchema.parse({ ...record, admin_notes: "n".repeat(max) }).admin_notes).toHaveLength(max);
    const tooLong = sellRecordSchema.safeParse({ ...record, admin_notes: "n".repeat(max + 1) });
    expect(tooLong.success ? "" : tooLong.error.issues[0]?.message).toBe("Notes must be 4,000 characters or fewer.");
  });

  it("measures notes after trimming and with browser line breaks counted once", () => {
    const max = ADMIN_LIMITS.notes;
    const text = `  ${"n".repeat(max - 2)}\r\nx  `;
    expect(sellRecordSchema.parse({ ...record, admin_notes: text }).admin_notes).toBe(`${"n".repeat(max - 2)}\nx`);
  });

  it("keeps line breaks, tabs and HTML-looking text in notes, and refuses hidden control characters", () => {
    const notes = "Line one\r\n\tLine two <b>bold</b>";
    expect(sellRecordSchema.parse({ ...record, admin_notes: notes }).admin_notes).toBe(
      "Line one\n\tLine two <b>bold</b>",
    );
    expect(sellRecordSchema.safeParse({ ...record, admin_notes: "a\u0000b" }).success).toBe(false);
    expect(sellRecordSchema.safeParse({ ...record, admin_notes: "a\u0008b" }).success).toBe(false);
  });
});

describe("the status of a contact message", () => {
  it.each([...sqlEnum("message_status")])("accepts %s", (status) => {
    expect(messageStatusSchema.parse(status)).toBe(status);
  });

  it.each(["", "reviewing", "completed", "Read", "read ", "deleted", "new\n"])("refuses %j", (status) => {
    const result = messageStatusSchema.safeParse(status);
    expect(result.success).toBe(false);
    expect(result.success ? "" : result.error.issues[0]?.message).toBe("Choose a status from the list.");
  });

  it.each([null, undefined, 1, ["read"]])("refuses a value that is not text (%#)", (status) => {
    expect(messageStatusSchema.safeParse(status).success).toBe(false);
  });
});
