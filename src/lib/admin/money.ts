/**
 * Money typed by the owner in the admin area. The database stores whole cents
 * (sell_submissions.offer_cents, an integer that is never negative); the owner
 * types dollars. Pure functions with no floating point maths, so 19.99 is
 * always exactly 1999 cents.
 */

/** Far above any real offer, and safely inside a 32-bit database integer. */
export const MAX_OFFER_CENTS = 1_000_000_000; // $10,000,000.00

export type DollarsResult = { ok: true; cents: number | null } | { ok: false; message: string };

const AMOUNT_MESSAGE = "Enter an amount in dollars, like 250 or 249.50.";

/**
 * "1,250", "1250.5", "$1,250.50" and " 1 250 " all become cents. An empty
 * answer means "no offer recorded" and becomes null.
 */
export function dollarsToCents(input: string): DollarsResult {
  const text = input.trim().replace(/^\$/, "").replace(/[\s,]/g, "");
  if (text === "") return { ok: true, cents: null };

  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return { ok: false, message: AMOUNT_MESSAGE };

  const dollars = Number(match[1]);
  // "5" after the point means fifty cents, not five.
  const cents = Number((match[2] ?? "").padEnd(2, "0"));
  const total = dollars * 100 + cents;
  if (total > MAX_OFFER_CENTS) return { ok: false, message: "Enter an amount of 10,000,000 or less." };
  return { ok: true, cents: total };
}

/** Cents as the plain number to put back into the amount field: 125050 becomes "1250.50". */
export function centsToDollarsInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isInteger(cents) || cents < 0) return "";
  const dollars = Math.floor(cents / 100);
  const rest = cents % 100;
  return rest === 0 ? String(dollars) : `${dollars}.${String(rest).padStart(2, "0")}`;
}
