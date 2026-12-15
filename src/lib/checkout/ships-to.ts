import { siteConfig } from "@/config/site";

/** "Canada and United States", from the country codes in src/config/site.ts. */
export function shipsToText(codes: readonly string[] = siteConfig.commerce.shipsTo, locale = "en"): string {
  const names = new Intl.DisplayNames([locale], { type: "region" });
  const list = codes.map((code) => {
    try {
      // "the United States" reads better in a sentence than a bare "United States".
      return code === "US" ? "the United States" : code === "GB" ? "the United Kingdom" : (names.of(code) ?? code);
    } catch {
      return code;
    }
  });
  return new Intl.ListFormat(locale, { style: "long", type: "conjunction" }).format(list);
}
