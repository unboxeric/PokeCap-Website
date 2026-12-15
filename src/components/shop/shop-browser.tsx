import { connection } from "next/server";
import { ClockCountdownIcon } from "@phosphor-icons/react/dist/ssr";
import { ProductCard } from "@/components/cards/product-card";
import { siteConfig } from "@/config/site";
import { listProducts, listSets } from "@/lib/catalog/queries";
import {
  isFreeFormQuery,
  parseShopSearchParams,
  resultsHeading,
  shopHref,
  toProductFilters,
  type RawSearchParams,
  type ShopQuery,
} from "@/lib/catalog/search-params";
import type { ProductPage } from "@/lib/catalog/types";
import { rateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/request";
import { plural } from "@/lib/utils";
import { ActiveFilters } from "./active-filters";
import { Pagination } from "./pagination";
import { ShopEmpty } from "./shop-empty";
import { ShopFilters } from "./shop-filters";
import { RESULTS_HEADING_ID, ResultsRegion, ShopNavigationProvider } from "./shop-navigation";
import { ShopToolbar } from "./shop-toolbar";
import { SearchTracker } from "./trackers";

/** "18 listings" or, when there are several pages, "Showing 13 to 18 of 18 listings". */
function countSentence(page: ProductPage): string {
  if (page.total === 0) return "No listings found";
  if (page.pageCount <= 1) return plural(page.total, "listing");
  const first = (page.page - 1) * page.pageSize + 1;
  const last = Math.min(page.total, first + page.items.length - 1);
  return `Showing ${first} to ${last} of ${plural(page.total, "listing")}`;
}

/** Load one page of listings. A page number past the end shows the last page instead of nothing. */
async function loadPage(query: ShopQuery): Promise<ProductPage> {
  const page = await listProducts(toProductFilters(query));
  if (page.items.length === 0 && page.total > 0 && query.page > page.pageCount) {
    return listProducts(toProductFilters({ ...query, page: page.pageCount }));
  }
  return page;
}

/**
 * Typed searches and price ranges have endless variations, so each one is a
 * fresh database query. Those are rate limited per visitor; browsing by
 * category, set or condition is served from the cache and is not.
 */
async function searchAllowed(query: ShopQuery) {
  if (!isFreeFormQuery(query)) return { success: true, retryAfter: 0 };
  // The limiter reads the clock, which Next.js only allows once we have said "this runs per request".
  await connection();
  // Shares the "light reads" allowance (60 a minute), counted separately from the cart.
  return rateLimit("cart", `shop-search:${await getClientIp()}`);
}

interface ShopBrowserProps {
  searchParams: Promise<RawSearchParams>;
  /**
   * ID and classes for the outer element. The wrapper is drawn here, after the
   * data has loaded, so the whole block reaches the browser in one piece (the
   * shop page's no-JavaScript fallback depends on that).
   */
  id?: string;
  className?: string;
}

/**
 * Everything on the shop page that depends on the URL: search and sort,
 * filters, the result count, the grid and the pager. Reads the request, so
 * the page renders it inside <Suspense>.
 */
export async function ShopBrowser({ searchParams, id, className }: ShopBrowserProps) {
  const requested = parseShopSearchParams(await searchParams);
  const currency = siteConfig.commerce.currency;

  const limit = await searchAllowed(requested);
  const [sets, page] = await Promise.all([listSets(), limit.success ? loadPage(requested) : null]);
  // From here on, "the query" is what is actually on screen (the page number may have been pulled back).
  const query: ShopQuery = page ? { ...requested, page: page.page } : requested;

  return (
    <div id={id} className={className}>
      <ShopNavigationProvider query={query}>
        <ShopToolbar />

        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
          <ShopFilters sets={sets} currency={currency} />

          <section aria-labelledby={RESULTS_HEADING_ID} className="min-w-0">
            <h2 id={RESULTS_HEADING_ID} tabIndex={-1} className="display-md rounded-lg [overflow-wrap:anywhere]">
              {resultsHeading(query)}
            </h2>

            {page ? (
              <>
                {/* Announced by screen readers whenever the results change. */}
                <p role="status" aria-live="polite" aria-atomic="true" className="mt-2 text-ink-soft">
                  {countSentence(page)}
                  {page.pageCount > 1 ? (
                    <span className="visually-hidden">
                      , page {page.page} of {page.pageCount}
                    </span>
                  ) : null}
                </p>
                <SearchTracker query={query.q} results={page.total} />

                <div className="mt-4 empty:hidden">
                  <ActiveFilters query={query} currency={currency} />
                </div>

                <ResultsRegion className="mt-6">
                  {page.items.length > 0 ? (
                    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:gap-x-6">
                      {page.items.map((product, index) => (
                        <li key={product.id} className="flex">
                          <ProductCard product={product} priority={index < 3} className="w-full" />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <ShopEmpty query={query} />
                  )}
                </ResultsRegion>

                <Pagination page={page.page} pageCount={page.pageCount} />
              </>
            ) : (
              <div role="alert" className="sticker mt-6 flex gap-4 bg-cream p-5 sm:p-6">
                <ClockCountdownIcon
                  size={32}
                  weight="duotone"
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-teal-deep"
                />
                <div>
                  <p className="font-bold">That was a lot of searches in a short time.</p>
                  <p className="mt-1 text-ink-soft">
                    Please wait{" "}
                    {limit.retryAfter > 60 ? `about ${Math.ceil(limit.retryAfter / 60)} minutes` : "a minute"}, then{" "}
                    {/* A plain link on purpose: it reloads the page, which asks the server afresh. */}
                    <a href={shopHref(query)} className="link">
                      try again
                    </a>
                    .
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      </ShopNavigationProvider>
    </div>
  );
}
