import { XIcon } from "@phosphor-icons/react/dist/ssr";
import { CLEAR_FILTERS, activeFilters, type ShopQuery } from "@/lib/catalog/search-params";
import { ShopLink } from "./shop-navigation";

const pill =
  "border-pine bg-paper hover:bg-aqua inline-flex min-h-11 items-center gap-2 rounded-full border-2 py-1 pr-3 pl-4 text-[0.95rem] font-bold transition-colors";

/** One removable chip per filter in use, plus a way to clear them all. Renders nothing when no filter is set. */
export function ActiveFilters({ query, currency }: { query: ShopQuery; currency: string }) {
  const filters = activeFilters(query, currency);
  if (filters.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <ul aria-label="Filters in use" className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <li key={filter.key}>
            <ShopLink patch={filter.remove} focusResults className={pill}>
              <span className="visually-hidden">Remove filter: </span>
              <span className="max-w-[16rem] truncate">{filter.label}</span>
              <XIcon size={16} weight="bold" aria-hidden="true" />
            </ShopLink>
          </li>
        ))}
      </ul>
      {filters.length > 1 ? (
        <ShopLink patch={CLEAR_FILTERS} focusResults className="link inline-flex min-h-11 items-center">
          Clear all
        </ShopLink>
      ) : null}
    </div>
  );
}
