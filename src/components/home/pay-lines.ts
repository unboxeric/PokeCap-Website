/**
 * The words of the big video band on the home page, worked out from the
 * config so they never say more than the owner has confirmed.
 *
 * Pure functions with no React in them, so they are easy to test.
 */

/** "Trade" -> "trade", but "e-Transfer" and "PayPal" keep their own capitals. */
function inSentence(method: string): string {
  const rest = method.slice(1);
  const isPlainWord = rest === rest.toLowerCase();
  return isPlainWord ? method.charAt(0).toLowerCase() + rest : method;
}

/**
 * The ways PokeCap pays, as one or two lines for the big lettering that
 * follows "We pay by":
 * ["Cash", "e-Transfer", "Trade"] -> ["cash, e-Transfer", "or trade."].
 * Returns null while the owner has not confirmed any, so the band can use
 * a line that promises nothing instead.
 */
export function payLines(methods: readonly string[] | null): readonly string[] | null {
  const cleaned = (methods ?? [])
    .map((method) => method.trim())
    .filter(Boolean)
    .map(inSentence);
  if (cleaned.length === 0) return null;
  if (cleaned.length === 1) return [`${cleaned[0]}.`];
  const last = cleaned[cleaned.length - 1];
  return [cleaned.slice(0, -1).join(", "), `or ${last}.`];
}
