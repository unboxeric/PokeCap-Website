"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { CaretDownIcon, SlidersHorizontalIcon } from "@phosphor-icons/react";
import { capClass } from "@/components/ui/button";
import { InputField, SelectField } from "@/components/ui/field";
import { track } from "@/lib/analytics/track";
import {
  CLEAR_FILTERS,
  SHOP_PATH,
  activeFilters,
  isUnreadablePrice,
  parsePriceInput,
  priceParam,
  type ShopQuery,
} from "@/lib/catalog/search-params";
import {
  CARD_CONDITIONS,
  PRODUCT_CATEGORIES,
  categoryLabels,
  conditionLabels,
  type CardCondition,
  type ProductCategory,
} from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { ShopLink, useShopNavigation } from "./shop-navigation";

const PRICE_ERROR = "Use numbers only, like 25 or 25.50.";

const radioRow =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2 transition-colors hover:bg-white/80 has-[:checked]:bg-aqua/55 has-[:checked]:font-bold";

interface FilterFormProps {
  /** Set names that have listings, A to Z. */
  sets: readonly string[];
  /** Currency code shown beside the price boxes. */
  currency: string;
  /** Called after the form has been applied (the phone layout uses it to fold the panel away). */
  onApplied?: () => void;
  /** Send keyboard focus to the results after applying. */
  focusResults?: boolean;
}

/**
 * The filter controls. An ordinary GET form: without JavaScript you choose
 * and press "Apply filters". With JavaScript each choice applies as soon as
 * it is made, and the button is only needed for the price boxes.
 */
function FilterForm({ sets, currency, onApplied, focusResults = false }: FilterFormProps) {
  const { query, pendingQuery, apply } = useShopNavigation();
  const formId = useId();

  // The price boxes hold what is being typed. When the URL's prices change
  // some other way (a removed chip, the back button), the boxes follow.
  const urlMin = priceParam(query.minPrice);
  const urlMax = priceParam(query.maxPrice);
  const [min, setMin] = useState(urlMin);
  const [max, setMax] = useState(urlMax);
  const [errors, setErrors] = useState<{ min?: string; max?: string }>({});
  const [seenPrices, setSeenPrices] = useState(`${urlMin}|${urlMax}`);
  if (seenPrices !== `${urlMin}|${urlMax}`) {
    setSeenPrices(`${urlMin}|${urlMax}`);
    setMin(urlMin);
    setMax(urlMax);
    setErrors({});
  }

  // A set named in the URL that has no listings still appears, so the form matches the page.
  const setOptions = pendingQuery.set && !sets.includes(pendingQuery.set) ? [pendingQuery.set, ...sets] : sets;
  const anyActive = activeFilters(query).length > 0;

  function choose(filter: string, value: string | boolean | null, patch: Partial<ShopQuery>) {
    track("filter_applied", { filter, value: value === null ? "any" : value });
    apply(patch);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = {
      min: isUnreadablePrice(min) ? PRICE_ERROR : undefined,
      max: isUnreadablePrice(max) ? PRICE_ERROR : undefined,
    };
    setErrors(nextErrors);
    if (nextErrors.min || nextErrors.max) {
      const field = nextErrors.min ? "min" : "max";
      event.currentTarget.querySelector<HTMLInputElement>(`input[name="${field}"]`)?.focus();
      return;
    }

    let low = parsePriceInput(min);
    let high = parsePriceInput(max);
    if (low !== null && high !== null && low > high) [low, high] = [high, low];
    if (low !== query.minPrice || high !== query.maxPrice) {
      track("filter_applied", { filter: "price", min: low, max: high });
    }
    apply({ minPrice: low, maxPrice: high }, { focusResults });
    onApplied?.();
  }

  return (
    <form
      aria-label="Filter the listings"
      action={SHOP_PATH}
      method="get"
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-6"
    >
      {/* Search words and sort order live in the toolbar; carry them along on a plain submit. */}
      {query.q ? <input type="hidden" name="q" value={query.q} /> : null}
      <input type="hidden" name="sort" value={pendingQuery.sort} />

      <fieldset>
        <legend className="field-label">Category</legend>
        <div className="-mx-2 flex flex-col">
          <label className={radioRow}>
            <input
              type="radio"
              name="category"
              value=""
              checked={pendingQuery.category === null}
              onChange={() => choose("category", null, { category: null })}
              className="size-5 shrink-0"
            />
            <span>Everything</span>
          </label>
          {PRODUCT_CATEGORIES.map((category: ProductCategory) => (
            <label key={category} className={radioRow}>
              <input
                type="radio"
                name="category"
                value={category}
                checked={pendingQuery.category === category}
                onChange={() => choose("category", category, { category })}
                className="size-5 shrink-0"
              />
              <span>{categoryLabels[category]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <SelectField
        id={`${formId}-set`}
        label="Set"
        name="set"
        required={false}
        value={pendingQuery.set ?? ""}
        onChange={(event) => {
          const set = event.target.value || null;
          choose("set", set, { set });
        }}
      >
        <option value="">Any set</option>
        {setOptions.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </SelectField>

      <SelectField
        id={`${formId}-condition`}
        label="Condition"
        name="condition"
        required={false}
        hint="For single cards. Sealed product and graded slabs have no condition grade."
        value={pendingQuery.condition ?? ""}
        onChange={(event) => {
          const condition = (event.target.value || null) as CardCondition | null;
          choose("condition", condition, { condition });
        }}
      >
        <option value="">Any condition</option>
        {CARD_CONDITIONS.map((condition) => (
          <option key={condition} value={condition}>
            {conditionLabels[condition]} ({condition})
          </option>
        ))}
      </SelectField>

      <fieldset>
        <legend className="field-label">Price ({currency})</legend>
        <div className="grid grid-cols-2 gap-3">
          <InputField
            id={`${formId}-min`}
            label="From"
            name="min"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            required={false}
            maxLength={12}
            placeholder="0"
            value={min}
            onChange={(event) => setMin(event.target.value)}
            error={errors.min}
          />
          <InputField
            id={`${formId}-max`}
            label="To"
            name="max"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            required={false}
            maxLength={12}
            placeholder="Any"
            value={max}
            onChange={(event) => setMax(event.target.value)}
            error={errors.max}
          />
        </div>
      </fieldset>

      <label className={cn(radioRow, "-mx-2")}>
        <input
          type="checkbox"
          name="stock"
          value="in"
          checked={pendingQuery.inStock}
          onChange={(event) => choose("in_stock", event.target.checked, { inStock: event.target.checked })}
          className="size-5 shrink-0"
        />
        <span>In stock only</span>
      </label>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" className={capClass({ tone: "teal" })}>
          Apply filters
        </button>
        {anyActive ? (
          <ShopLink patch={CLEAR_FILTERS} focusResults className="link inline-flex min-h-11 items-center">
            Clear all
          </ShopLink>
        ) : null}
      </div>
    </form>
  );
}

type ShopFiltersProps = Pick<FilterFormProps, "sets" | "currency">;

/**
 * Filters for the shop: a panel beside the results on wide screens, and a
 * fold-away "Filters" section above them on phones. Only one of the two is
 * ever displayed; each is its own form, so nothing is submitted twice.
 */
export function ShopFilters({ sets, currency }: ShopFiltersProps) {
  const { query } = useShopNavigation();
  const disclosure = useRef<HTMLDetailsElement>(null);
  // The search box is not part of this panel, so it does not count towards the number on the button.
  const count = activeFilters(query).filter((filter) => filter.key !== "q").length;

  return (
    <>
      <details ref={disclosure} className="group lg:hidden">
        <summary
          className={capClass(
            { tone: "paper" },
            "w-full list-none justify-between sm:w-auto sm:min-w-56 [&::-webkit-details-marker]:hidden",
          )}
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontalIcon size={20} weight="bold" aria-hidden="true" />
            Filters
            {count > 0 ? (
              <span className="tabular rounded-full border-2 border-pine bg-aqua px-2 text-[0.85rem] leading-snug">
                {count}
                <span className="visually-hidden"> in use</span>
              </span>
            ) : null}
          </span>
          <CaretDownIcon
            size={18}
            weight="bold"
            aria-hidden="true"
            className="transition-transform duration-200 group-open:rotate-180"
          />
        </summary>
        <div className="sticker mt-4 p-5">
          <FilterForm
            sets={sets}
            currency={currency}
            focusResults
            onApplied={() => {
              if (disclosure.current) disclosure.current.open = false;
            }}
          />
        </div>
      </details>

      <div className="sticker hidden p-5 lg:block">
        <h2 className="display-sm mb-5">Filters</h2>
        <FilterForm sets={sets} currency={currency} />
      </div>
    </>
  );
}
