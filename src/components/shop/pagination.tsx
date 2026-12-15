import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import { pageSlots } from "@/lib/catalog/search-params";
import { cn } from "@/lib/utils";
import { ShopLink } from "./shop-navigation";

const cell =
  "font-display inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border-[length:var(--outline-width)] px-3 text-[1.02rem] font-semibold";
const linkCell = "border-pine bg-paper hover:bg-aqua transition-colors";
const offCell = "border-pine/35 text-ink-soft";

/** Previous / page numbers / next, as real links to each page. Renders nothing for a single page. */
export function Pagination({ page, pageCount }: { page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  const slots = pageSlots(page, pageCount);

  return (
    <nav aria-label="Pages of results" className="mt-12">
      <ul className="flex flex-wrap items-center justify-center gap-2">
        <li>
          {page > 1 ? (
            <ShopLink
              patch={{ page: page - 1 }}
              history="push"
              scroll
              focusResults
              rel="prev"
              className={cn(cell, linkCell)}
            >
              <CaretLeftIcon size={16} weight="bold" aria-hidden="true" />
              <span className="max-sm:sr-only">Previous</span>
              <span className="sr-only"> page</span>
            </ShopLink>
          ) : (
            <span aria-disabled="true" className={cn(cell, offCell)}>
              <CaretLeftIcon size={16} weight="bold" aria-hidden="true" />
              <span className="max-sm:sr-only">Previous</span>
              <span className="sr-only"> page (you are on the first page)</span>
            </span>
          )}
        </li>

        {slots.map((slot, index) =>
          slot === "gap" ? (
            <li key={`gap-${index}`} aria-hidden="true" className="px-1 font-bold text-ink-soft">
              …
            </li>
          ) : slot === page ? (
            <li key={slot}>
              <span aria-current="page" className={cn(cell, "border-pine bg-aqua shadow-[var(--shadow-sticker-sm)]")}>
                <span className="sr-only">Page </span>
                {slot}
                <span className="sr-only">, current page</span>
              </span>
            </li>
          ) : (
            <li key={slot}>
              <ShopLink patch={{ page: slot }} history="push" scroll focusResults className={cn(cell, linkCell)}>
                <span className="sr-only">Page </span>
                {slot}
              </ShopLink>
            </li>
          ),
        )}

        <li>
          {page < pageCount ? (
            <ShopLink
              patch={{ page: page + 1 }}
              history="push"
              scroll
              focusResults
              rel="next"
              className={cn(cell, linkCell)}
            >
              <span className="max-sm:sr-only">Next</span>
              <span className="sr-only"> page</span>
              <CaretRightIcon size={16} weight="bold" aria-hidden="true" />
            </ShopLink>
          ) : (
            <span aria-disabled="true" className={cn(cell, offCell)}>
              <span className="max-sm:sr-only">Next</span>
              <span className="sr-only"> page (you are on the last page)</span>
              <CaretRightIcon size={16} weight="bold" aria-hidden="true" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
