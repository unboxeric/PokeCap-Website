import { serializeJsonLd } from "@/content/json-ld";

/**
 * Writes structured data (schema.org JSON-LD) into the page for search engines.
 *
 * Only pass data built from our own files (src/config/site.ts and
 * src/content/). Never pass anything a visitor typed. The text is escaped by
 * serializeJsonLd, so even a stray "<" in our own wording cannot break out of
 * the <script> tag. This is the one allowed use of dangerouslySetInnerHTML on
 * the site (see the security rules in CLAUDE.md).
 */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
