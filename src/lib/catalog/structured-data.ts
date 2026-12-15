import { absoluteUrl } from "@/lib/utils";
import { setLine } from "./describe";
import { categoryLabels, type Product } from "./types";

/**
 * Structured data (schema.org JSON-LD) for search engines, built only from
 * our own catalogue fields. Pure functions: the page decides where to put it.
 */

export interface Crumb {
  name: string;
  /** Site-relative path, such as "/shop". */
  path: string;
}

const DESCRIPTION_LIMIT = 500;

/** schema.org Product with one Offer, for a listing page. */
export function productJsonLd(product: Product, siteUrl: string, sellerName: string) {
  const url = absoluteUrl(`/shop/${product.slug}`, siteUrl);
  const set = setLine(product);
  const description = product.description.trim() || [product.name, set].filter(Boolean).join(", ");

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: description.slice(0, DESCRIPTION_LIMIT),
    sku: product.id,
    category: categoryLabels[product.category],
    url,
    ...(product.imageUrls.length > 0 ? { image: product.imageUrls.map((image) => absoluteUrl(image, siteUrl)) } : {}),
    offers: {
      "@type": "Offer",
      url,
      price: (product.priceCents / 100).toFixed(2),
      priceCurrency: product.currency,
      availability: product.available > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      // Only sealed product and supplies are sold as new; cards and slabs make no claim either way.
      ...(product.category === "sealed" || product.category === "accessories"
        ? { itemCondition: "https://schema.org/NewCondition" }
        : {}),
      seller: { "@type": "Organization", name: sellerName },
    },
  };
}

/** schema.org BreadcrumbList matching the breadcrumb shown on the page. */
export function breadcrumbJsonLd(crumbs: readonly Crumb[], siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path, siteUrl),
    })),
  };
}

/**
 * JSON for a <script type="application/ld+json"> tag. Product names and
 * descriptions come from the database, so the characters that could close the
 * script tag or start markup are written as unicode escapes instead.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
