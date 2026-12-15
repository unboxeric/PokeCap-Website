import Link from "next/link";
import { CLEAR_FILTERS, activeFilters, type ShopQuery } from "@/lib/catalog/search-params";
import { capClass } from "@/components/ui/button";
import { ShopLink } from "./shop-navigation";

/** Shown when no listing matches: says why that might be and what to try next. */
export function ShopEmpty({ query }: { query: ShopQuery }) {
  const filters = activeFilters(query);
  const narrowed = filters.length > 0;
  const otherFilters = filters.filter((filter) => filter.key !== "q").length;

  return (
    <div className="sticker flex flex-col items-center px-5 py-12 text-center sm:px-8">
      {/* Three empty card sleeves: decoration only. */}
      <div aria-hidden="true" className="relative mb-6 h-32 w-40">
        {[-14, 0, 14].map((tilt) => (
          <div
            key={tilt}
            className="absolute top-2 left-1/2 aspect-[63/88] w-[4.5rem] origin-bottom rounded-[0.5rem] border-[2.5px] border-dashed border-pine/45 bg-white/60"
            style={{ transform: `translateX(-50%) rotate(${tilt}deg) translateX(${tilt * 1.6}px)` }}
          />
        ))}
      </div>

      <p className="display-sm">
        {query.q ? `Nothing matches “${query.q}”` : narrowed ? "Nothing matches those filters" : "No listings yet"}
      </p>

      {narrowed ? (
        <>
          <ul className="mt-3 flex max-w-[44ch] list-disc flex-col gap-1 pl-5 text-left text-ink-soft">
            {query.q ? <li>Check the spelling, or search for just the card name.</li> : null}
            {otherFilters > 0 ? <li>Remove one of the filters shown above the results.</li> : null}
            {query.inStock ? <li>Turn off “In stock only” to see sold out listings too.</li> : null}
            <li>
              Looking for one particular card?{" "}
              <Link href="/contact" className="link">
                Tell us what you are after
              </Link>
              .
            </li>
          </ul>
          <ShopLink patch={CLEAR_FILTERS} focusResults className={capClass({ tone: "lagoon" }, "mt-6")}>
            {query.q && otherFilters === 0 ? "Clear the search" : "Clear all filters"}
          </ShopLink>
        </>
      ) : (
        <p className="mt-2 max-w-[40ch] text-ink-soft">
          The binder is empty right now. New listings show up here as soon as they are added.
        </p>
      )}
    </div>
  );
}
