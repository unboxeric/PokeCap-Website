"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
}

function isCurrent(item: NavItem, pathname: string, search: URLSearchParams) {
  const [path, query] = item.href.split("?");
  if (path !== pathname) return false;
  const wanted = new URLSearchParams(query ?? "");
  // "/shop" is current only when no category is selected; "/shop?category=x" only for x.
  if ([...wanted.keys()].length === 0) return !search.has("category");
  return [...wanted.entries()].every(([key, value]) => search.get(key) === value);
}

const linkClass =
  "font-display rounded-full px-3 py-2 text-[1.02rem] font-semibold transition-colors hover:bg-white/70 aria-[current=page]:bg-aqua aria-[current=page]:shadow-[inset_0_0_0_2px_var(--color-pine)]";

/** Primary navigation with the current page marked. Reads the URL, so render it inside <Suspense>. */
export function NavLinks({ items, className, onNavigate }: { items: readonly NavItem[]; className?: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const search = useSearchParams();
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={isCurrent(item, pathname, search) ? "page" : undefined}
            className={cn(linkClass, "block")}
            onClick={onNavigate}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Same markup without URL awareness: the prerendered fallback for NavLinks. */
export function NavLinksStatic({ items, className }: { items: readonly NavItem[]; className?: string }) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className={cn(linkClass, "block")}>
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
