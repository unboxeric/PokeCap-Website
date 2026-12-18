import Link from "next/link";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import { capClass } from "@/components/ui/button";
import { formatCount } from "@/lib/admin/format";
import { PAGE_SIZE } from "@/lib/admin/paging";
import { cn, plural } from "@/lib/utils";

interface PaginationProps {
  page: number;
  pageCount: number;
  /** How many rows there are across every page. */
  total: number;
  /** What one row is called, for "21 to 40 of 53 sell requests". */
  noun: string;
  nounPlural?: string;
  /** Builds the address of a page, keeping any filter that is on. */
  hrefFor: (page: number) => string;
}

/** "Previous" and "Next" under a list, with where you are. Shows only the count when there is one page. */
export function Pagination({ page, pageCount, total, noun, nounPlural, hrefFor }: PaginationProps) {
  if (total === 0) return null;
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(total, page * PAGE_SIZE);
  const summary =
    pageCount > 1
      ? `${formatCount(first)} to ${formatCount(last)} of ${plural(total, noun, nounPlural)}`
      : plural(total, noun, nounPlural);

  // The summary is full ink, not ink-soft: it sits straight on the admin area's colour wash (see AdminShell).
  if (pageCount <= 1) return <p className="mt-3 text-[0.95rem] text-ink">{summary}</p>;

  const disabledClass = "pointer-events-none";
  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-[0.95rem] text-ink">
        {summary}
        <span className="visually-hidden">
          , page {page} of {pageCount}
        </span>
      </p>
      <ul className="flex items-center gap-2">
        <li>
          {page > 1 ? (
            <Link href={hrefFor(page - 1)} className={capClass({ tone: "paper", size: "sm" })} rel="prev">
              <CaretLeftIcon aria-hidden="true" weight="bold" className="size-4" />
              Previous
            </Link>
          ) : (
            // Not a link on the first page, but kept in place so the buttons do not jump about.
            <span aria-disabled="true" className={cn(capClass({ tone: "paper", size: "sm" }), disabledClass)}>
              <CaretLeftIcon aria-hidden="true" weight="bold" className="size-4" />
              Previous
            </span>
          )}
        </li>
        <li aria-hidden="true" className="tabular px-1 text-[0.95rem] font-semibold">
          {page} / {pageCount}
        </li>
        <li>
          {page < pageCount ? (
            <Link href={hrefFor(page + 1)} className={capClass({ tone: "paper", size: "sm" })} rel="next">
              Next
              <CaretRightIcon aria-hidden="true" weight="bold" className="size-4" />
            </Link>
          ) : (
            <span aria-disabled="true" className={cn(capClass({ tone: "paper", size: "sm" }), disabledClass)}>
              Next
              <CaretRightIcon aria-hidden="true" weight="bold" className="size-4" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
