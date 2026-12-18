"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDotsIcon,
  DatabaseIcon,
  EnvelopeSimpleIcon,
  HandCoinsIcon,
  HouseIcon,
  ImagesIcon,
  ListChecksIcon,
  type Icon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const ITEMS: readonly { href: string; label: string; icon: Icon }[] = [
  { href: "/admin", label: "Overview", icon: HouseIcon },
  { href: "/admin/schedule", label: "Vending schedule", icon: CalendarDotsIcon },
  { href: "/admin/sell-requests", label: "Sell requests", icon: HandCoinsIcon },
  { href: "/admin/messages", label: "Messages", icon: EnvelopeSimpleIcon },
  { href: "/admin/data", label: "Stored data", icon: DatabaseIcon },
  { href: "/admin/media", label: "Media", icon: ImagesIcon },
  { href: "/admin/setup", label: "Setup", icon: ListChecksIcon },
];

/** The overview is current only on /admin itself; the others are current on their own pages too. */
function isCurrent(href: string, pathname: string | null): boolean {
  if (!pathname) return false;
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex flex-wrap gap-1.5 lg:flex-col lg:gap-1">
      {ITEMS.map(({ href, label, icon: ItemIcon }) => {
        const current = isCurrent(href, pathname);
        return (
          <li key={href}>
            <Link
              href={href}
              // "page" on the page itself, "true" on a page beneath it (an entry being edited, say).
              aria-current={current ? (pathname === href ? "page" : "true") : undefined}
              className={cn(
                "flex min-h-11 items-center gap-2 rounded-full border-2 px-3.5 py-1.5 text-[0.97rem] font-bold no-underline transition-colors",
                current ? "border-pine bg-aqua" : "border-transparent hover:border-pine/30 hover:bg-paper",
              )}
            >
              <ItemIcon aria-hidden="true" weight={current ? "fill" : "bold"} className="size-5 shrink-0" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The admin area's own navigation, with the current section marked. Reads the address, so render it inside <Suspense>. */
export function AdminNav() {
  return <NavList pathname={usePathname()} />;
}

/** The same links without a current mark: what is shown for the instant before the address is known. */
export function AdminNavStatic() {
  return <NavList pathname={null} />;
}
