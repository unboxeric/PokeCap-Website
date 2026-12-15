"use client";

import { useId, useState, type FormEvent } from "react";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { capClass } from "@/components/ui/button";
import { track } from "@/lib/analytics/track";
import { MAX_SEARCH_LENGTH, SHOP_PATH, priceParam, type ShopQuery } from "@/lib/catalog/search-params";
import { SORT_OPTIONS, sortLabels, type ProductSort } from "@/lib/catalog/types";
import { useShopNavigation } from "./shop-navigation";

/** The parts of the shop state this form does not show, carried along so a plain form submit keeps them. */
function CarriedFilters({ query }: { query: ShopQuery }) {
  return (
    <>
      {query.category ? <input type="hidden" name="category" value={query.category} /> : null}
      {query.set ? <input type="hidden" name="set" value={query.set} /> : null}
      {query.condition ? <input type="hidden" name="condition" value={query.condition} /> : null}
      {query.minPrice !== null ? <input type="hidden" name="min" value={priceParam(query.minPrice)} /> : null}
      {query.maxPrice !== null ? <input type="hidden" name="max" value={priceParam(query.maxPrice)} /> : null}
      {query.inStock ? <input type="hidden" name="stock" value="in" /> : null}
    </>
  );
}

/**
 * Search box and sort order. It is an ordinary GET form pointing at /shop, so
 * it works with JavaScript switched off; with JavaScript it navigates without
 * a full page load and the sort order applies as soon as it is chosen.
 */
export function ShopToolbar() {
  const { query, pendingQuery, apply } = useShopNavigation();
  const searchId = useId();
  const sortId = useId();

  // What is typed in the box. When the URL's search changes some other way
  // (a removed chip, the back button), the box follows it.
  const [text, setText] = useState(query.q);
  const [seenQuery, setSeenQuery] = useState(query.q);
  if (seenQuery !== query.q) {
    setSeenQuery(query.q);
    setText(query.q);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply({ q: text.replace(/\s+/g, " ").trim() }, { history: "push", focusResults: true });
  }

  function changeSort(sort: ProductSort) {
    track("filter_applied", { filter: "sort", value: sort });
    apply({ sort });
  }

  return (
    <form
      role="search"
      aria-label="Search and sort the shop"
      action={SHOP_PATH}
      method="get"
      onSubmit={submit}
      className="flex flex-col gap-4 sm:flex-row sm:items-end"
    >
      <CarriedFilters query={query} />

      <div className="min-w-0 flex-1">
        <label htmlFor={searchId} className="field-label">
          Search
        </label>
        <div className="flex gap-2">
          <input
            id={searchId}
            type="search"
            name="q"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={MAX_SEARCH_LENGTH}
            placeholder="Card name, set or number"
            autoComplete="off"
            enterKeyHint="search"
            className="input min-w-0 flex-1"
          />
          <button type="submit" className={capClass({ tone: "lagoon" }, "shrink-0 max-sm:w-[2.875rem] max-sm:p-0")}>
            <MagnifyingGlassIcon size={20} weight="bold" aria-hidden="true" />
            <span className="max-sm:sr-only">Search</span>
          </button>
        </div>
      </div>

      <div>
        <label htmlFor={sortId} className="field-label">
          Sort by
        </label>
        <div className="flex gap-2">
          <select
            id={sortId}
            name="sort"
            value={pendingQuery.sort}
            onChange={(event) => changeSort(event.target.value as ProductSort)}
            className="input min-w-0 flex-1 sm:w-56 sm:flex-none"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {sortLabels[option]}
              </option>
            ))}
          </select>
          {/* Without JavaScript a select cannot act on its own, so it gets a button. */}
          <noscript>
            <button type="submit" className={capClass({ tone: "paper" })}>
              Apply
            </button>
          </noscript>
        </div>
      </div>
    </form>
  );
}
