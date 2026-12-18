/**
 * How long submissions are kept, and which ones are past that time.
 * Pure functions, no "server-only" import.
 *
 * The period comes from the sentence in src/config/site.ts
 * (legal.submissionRetention), the same words the privacy page shows, so the
 * admin area and the privacy page can never disagree. Today that sentence is
 * "up to 2 years after our last contact with you, ...".
 *
 * "Last contact" is measured from the later of a submission's two dates:
 * when it was sent, and when the owner last changed it (a sell request's
 * status, offer or notes). Contact messages have no "changed" date in the
 * database, so for them it is the date they were sent.
 */

export interface RetentionPeriod {
  months: number;
  /** "two years", "18 months": for headings and buttons. */
  label: string;
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  eighteen: 18,
  "twenty-four": 24,
  thirty: 30,
  "thirty-six": 36,
};
const WORDS_BY_NUMBER = new Map(Object.entries(NUMBER_WORDS).map(([word, number]) => [number, word]));

const PERIOD = /\b(\d{1,3}|[a-z]+(?:-[a-z]+)?)\s+(year|month)s?\b/gi;

/** Longest period this will accept (ten years), so a typo cannot turn into "keep for ever". */
const MAX_MONTHS = 120;

/** "two years" from 24, "one year" from 12, "18 months" from 18. */
export function describeMonths(months: number): string {
  const [amount, unit] = months % 12 === 0 ? [months / 12, "year"] : [months, "month"];
  const word = amount <= 12 ? (WORDS_BY_NUMBER.get(amount) ?? String(amount)) : String(amount);
  return `${word} ${unit}${amount === 1 ? "" : "s"}`;
}

/**
 * The period named in the retention sentence, or null when there is no
 * sentence or it names no period the code can read (then the admin area
 * does not offer to delete old submissions at all).
 */
export function retentionPeriodFrom(sentence: string | null | undefined): RetentionPeriod | null {
  // The first "<number> years" or "<number> months" in the sentence; words like "many years" are skipped.
  for (const [, rawAmount, unit] of (sentence ?? "").matchAll(PERIOD)) {
    const amount = /^\d+$/.test(rawAmount!) ? Number(rawAmount) : NUMBER_WORDS[rawAmount!.toLowerCase()];
    if (!amount) continue;
    const months = unit!.toLowerCase() === "year" ? amount * 12 : amount;
    return months <= MAX_MONTHS ? { months, label: describeMonths(months) } : null;
  }
  return null;
}

/**
 * The moment that is `months` calendar months before `now` (UTC). Anything
 * whose last contact is before this is past the retention period. A day that
 * does not exist in the target month (the 31st, or Feb 29) moves back to the
 * last day of that month, so the cutoff is never later than it should be.
 */
export function retentionCutoff(now: Date, months: number): Date {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() - months;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(
    Date.UTC(
      year,
      month,
      Math.min(now.getUTCDate(), lastDay),
      now.getUTCHours(),
      now.getUTCMinutes(),
      now.getUTCSeconds(),
      now.getUTCMilliseconds(),
    ),
  );
}

/** The later of the two dates (ISO timestamps); `updatedAt` is optional. */
export function lastContactOf(row: { createdAt: string; updatedAt?: string | null }): Date {
  const created = new Date(row.createdAt).getTime();
  const updated = row.updatedAt ? new Date(row.updatedAt).getTime() : Number.NaN;
  return new Date(Number.isNaN(updated) ? created : Math.max(created, updated));
}

/** True when the row's last contact was before the cutoff. A row with an unreadable date is kept. */
export function isPastRetention(row: { createdAt: string; updatedAt?: string | null }, cutoff: Date): boolean {
  const last = lastContactOf(row).getTime();
  return !Number.isNaN(last) && last < cutoff.getTime();
}

/**
 * Sent in a hidden field by the "delete old submissions" control once the
 * hold is complete. A plain POST without it deletes nothing.
 */
export const PURGE_CONFIRMATION = "delete-past-retention";
