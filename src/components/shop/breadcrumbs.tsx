import Link from "next/link";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import type { Crumb } from "@/lib/catalog/structured-data";

/** "Shop > Singles > Charizard ex". The last crumb is the current page, so it is text, not a link. */
export function Breadcrumbs({ crumbs }: { crumbs: readonly Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-1 text-[0.95rem] text-ink-soft">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <li key={crumb.path} className="flex min-w-0 items-center gap-x-1">
              {index > 0 ? <CaretRightIcon size={14} weight="bold" aria-hidden="true" className="shrink-0" /> : null}
              {last ? (
                <span aria-current="page" className="py-2.5 font-bold [overflow-wrap:anywhere] text-ink">
                  {crumb.name}
                </span>
              ) : (
                <Link href={crumb.path} className="link inline-flex min-h-11 items-center px-1">
                  {crumb.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
