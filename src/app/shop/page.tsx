import { Suspense } from "react";
import type { Metadata } from "next";
import { PuffText } from "@/components/brand/puff-text";
import { ShopBrowser } from "@/components/shop/shop-browser";
import { ShopSkeleton } from "@/components/shop/shop-skeleton";
import { siteConfig } from "@/config/site";
import { getCatalogSource } from "@/lib/catalog/queries";
import {
  EMPTY_SHOP_QUERY,
  activeFilters,
  parseShopSearchParams,
  shopHref,
  type RawSearchParams,
} from "@/lib/catalog/search-params";
import { categoryLabels, type ProductCategory } from "@/lib/catalog/types";

/** Element IDs the no-JavaScript rules below point at. */
const LOADING_ID = "shop-loading";
const BROWSER_ID = "shop-browser";

interface ShopPageProps {
  searchParams: Promise<RawSearchParams>;
}

const categoryDescriptions: Record<ProductCategory, string> = {
  singles: `Single Pokémon cards from ${siteConfig.name}, each listed with its set, number and condition.`,
  sealed: `Sealed Pokémon product from ${siteConfig.name}, such as booster boxes, bundles and trainer boxes.`,
  graded: `Graded Pokémon slabs from ${siteConfig.name}, each listed with its grading company and grade.`,
  accessories: `Sleeves, top loaders and other supplies from ${siteConfig.name} to keep your cards safe.`,
};

/** The tab title and search-engine details follow the chosen category and search. */
export async function generateMetadata({ searchParams }: ShopPageProps): Promise<Metadata> {
  const query = parseShopSearchParams(await searchParams);
  const base = query.q ? `Search results for “${query.q}”` : query.category ? categoryLabels[query.category] : "Shop";
  const title = query.page > 1 ? `${base}, page ${query.page}` : base;

  // Only the plain catalogue and its category pages are worth a search engine's time.
  // Every other combination of filters points back at one of those.
  const filtersBeyondCategory = activeFilters(query).some((filter) => filter.key !== "category");
  const canonical = shopHref({ ...EMPTY_SHOP_QUERY, category: query.category, page: query.page });

  return {
    title,
    description: query.category
      ? categoryDescriptions[query.category]
      : `Browse Pokémon singles, sealed product, graded slabs and supplies at ${siteConfig.name}. Search by card name, set or number.`,
    alternates: { canonical },
    robots: filtersBeyondCategory || query.sort !== EMPTY_SHOP_QUERY.sort ? { index: false, follow: true } : undefined,
  };
}

/** The page heading follows the category in the URL, so it waits for the request like the results do. */
async function ShopHeading({ searchParams }: ShopPageProps) {
  const { category } = parseShopSearchParams(await searchParams);
  return <PuffText text={category ? categoryLabels[category] : "Shop"} />;
}

/**
 * With JavaScript switched off, React cannot move the listings into place:
 * the browser receives them after the footer, inside a hidden box, and the
 * loading placeholder would stay on screen for ever. These few rules, which
 * only apply when scripting is off, hide the placeholder, un-hide that box and
 * draw it between the page heading and the footer. The search, filters, links
 * and paging are ordinary forms and links, so they then work as normal.
 *
 * The un-hiding rule sits in the "theme" cascade layer because globals.css
 * hides [hidden] elements with !important from the "base" layer, and among
 * !important rules an earlier layer wins.
 */
const NO_SCRIPT_CSS = `
  #${LOADING_ID} { display: none; }
  @layer theme { div[hidden]:has(#${BROWSER_ID}) { display: block !important; } }
  div[hidden]:has(#${BROWSER_ID}) { order: 1; }
  main { flex: none; }
  body footer { order: 2; }
`;

/**
 * The shop: every listing, with search, filters, sorting and paging.
 *
 * All of that state lives in the URL. Because the URL's search part is only
 * known when someone asks for the page, the frame below is prerendered and
 * the parts that read the URL stream in inside <Suspense>.
 */
export default function ShopPage({ searchParams }: ShopPageProps) {
  const sample = getCatalogSource() === "sample";

  return (
    <>
      <header className="shell pt-10 pb-8 sm:pt-14">
        <h1 className="display-lg">
          <Suspense fallback={<PuffText text="Shop" />}>
            <ShopHeading searchParams={searchParams} />
          </Suspense>
        </h1>
        <p className="lede mt-4">
          Singles, sealed product, graded slabs and supplies. Search by card name, set or card number, or narrow things
          down with the filters.
        </p>
        {sample ? (
          <p className="sticker sticker-flat mt-5 max-w-[68ch] bg-cream px-4 py-3 text-[0.95rem]">
            <strong>Sample catalogue.</strong> The shop&apos;s database is not connected yet, so these listings, prices
            and stock levels are examples only.
          </p>
        ) : null}
      </header>

      <noscript>
        <style>{NO_SCRIPT_CSS}</style>
      </noscript>

      <Suspense
        fallback={
          <div id={LOADING_ID} className="shell pb-16">
            <ShopSkeleton />
          </div>
        }
      >
        <ShopBrowser id={BROWSER_ID} className="shell pb-16" searchParams={searchParams} />
      </Suspense>
    </>
  );
}
