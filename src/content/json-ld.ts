/**
 * Structured data (schema.org JSON-LD) helpers.
 *
 * JSON-LD is the one place the site writes text straight into a <script> tag,
 * so the text has to be made safe first. Pure functions, no React and no
 * "server-only" import, so they can be unit tested.
 */

/**
 * Turns data into JSON that is safe inside <script type="application/ld+json">.
 *
 * JSON.stringify alone is not enough: a "<" in the data could spell
 * "</script>" and end the tag early. Each risky character is replaced with its
 * \uXXXX form, which a JSON parser reads back as exactly the same text:
 *   <  >  &        cannot open or close a tag, or start an HTML entity
 *   U+2028 U+2029  line separators that older JavaScript engines choke on
 */
export function serializeJsonLd(data: unknown): string {
  return (JSON.stringify(data) ?? "null")
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
