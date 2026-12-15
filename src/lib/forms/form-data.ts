/**
 * Small helpers for reading a submitted form. Pure (no "server-only", no zod)
 * so the browser and the server can both use them.
 */

/**
 * The honeypot: an extra input that real people never see or reach. Scripts
 * that fill in every field they find give themselves away by filling it.
 */
export const HONEYPOT_FIELD = "website";

/**
 * Upper bound for a value echoed back after a failed submit. Far above every
 * real field limit, so nobody's typing is cut short; it only stops a hostile
 * request from making the server send megabytes back.
 */
const MAX_ECHO_LENGTH = 20_000;

function text(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value : "";
}

/** The named fields as plain strings (missing fields and uploaded files become ""). */
export function formValues(formData: FormData, names: readonly string[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (const name of names) values[name] = text(formData.get(name)).slice(0, MAX_ECHO_LENGTH);
  return values;
}

export function isHoneypotFilled(formData: FormData): boolean {
  return text(formData.get(HONEYPOT_FIELD)).trim().length > 0;
}

/**
 * A quick, forgiving check for the newsletter box, so an obvious slip is
 * caught without a round trip. The server still does the real validation.
 */
export function quickEmailProblem(value: string): string | null {
  const email = value.trim();
  if (!email) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter an email address like name@example.com.";
  return null;
}
