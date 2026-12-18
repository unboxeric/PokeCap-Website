import Link from "next/link";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import { JsonLd } from "@/components/content/json-ld";
import { publicEnv } from "@/lib/env";
import { breadcrumbJsonLd, type Crumb } from "@/lib/seo/structured-data";
import { cn } from "@/lib/utils";

/**
 * The trail back to the home page, shown above a page's title, plus the same
 * trail as structured data for search engines.
 *
 *   <Breadcrumbs trail={[{ label: "Guides", path: "/guides" }, { label: "Graded cards", path: "/guides/graded-pokemon-cards" }]} />
 *
 * The last item is the current page: it is text, not a link.
 */
export function Breadcrumbs({ trail, className }: { trail: readonly Crumb[]; className?: string }) {
  const all: Crumb[] = [{ label: "Home", path: "/" }, ...trail];
  return (
    <>
      <nav aria-label="Breadcrumb" className={cn("text-ink-soft text-[0.95rem]", className)}>
        <ol className="flex flex-wrap items-center gap-x-1 gap-y-1">
          {all.map((crumb, index) => {
            const last = index === all.length - 1;
            return (
              <li key={crumb.path} className="flex items-center gap-x-1">
                {last ? (
                  <span aria-current="page" className="text-ink py-2.5 font-semibold">
                    {crumb.label}
                  </span>
                ) : (
                  <>
                    {/* Tall enough to tap comfortably; the short "Home" link is also made 44px wide. */}
                    <Link
                      href={crumb.path}
                      className={cn("link inline-flex min-h-11 items-center", index === 0 && "min-w-11 justify-center")}
                    >
                      {crumb.label}
                    </Link>
                    <CaretRightIcon aria-hidden="true" className="size-3.5 shrink-0" weight="bold" />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd data={breadcrumbJsonLd(trail, publicEnv.siteUrl)} />
    </>
  );
}
