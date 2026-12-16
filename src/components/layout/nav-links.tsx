"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export interface NavItem {
  href: string;
  label: string;
}

function isCurrent(item: NavItem, pathname: string, search: URLSearchParams) {
  const [path, query] = item.href.split("?");
  if (path !== pathname) return false;
  const wanted = new URLSearchParams(query ?? "");
  // A link with a query (none today) is current only when that query matches.
  if ([...wanted.keys()].length === 0) return true;
  return [...wanted.entries()].every(([key, value]) => search.get(key) === value);
}

// min-h-11: every link is at least 44px tall, in the header bar and in the phone menu alike.
const linkClass =
  "nav-link font-display flex min-h-11 items-center rounded-full px-3 py-2 text-[1.02rem] font-semibold hover:bg-white/70 aria-[current=page]:bg-aqua aria-[current=page]:shadow-[inset_0_0_0_2px_var(--color-pine)]";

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
            className={linkClass}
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
          <Link href={item.href} className={linkClass}>
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
