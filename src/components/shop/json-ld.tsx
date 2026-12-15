import { serializeJsonLd } from "@/lib/catalog/structured-data";

/**
 * Structured data for search engines. This is the one place the shop writes
 * raw HTML: the content is built from our own catalogue fields and
 * serializeJsonLd escapes "<", ">" and "&", so a product name can never close
 * the script tag or add markup.
 */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
