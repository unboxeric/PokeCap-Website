"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ACCOUNT_SECTIONS, isCurrentSection } from "@/lib/account/nav";

/**
 * Navigation between the sections of the account area. The current section
 * is marked for screen readers (aria-current) and drawn as a filled, outlined
 * pill, so it never relies on colour alone.
 *
 * On a phone the links wrap onto as many rows as they need; from large
 * screens up they stack as a sidebar list.
 */
export function AccountNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Account">
      <ul className="flex flex-wrap gap-1.5 lg:flex-col lg:flex-nowrap">
        {ACCOUNT_SECTIONS.map((section) => {
          const current = isCurrentSection(section.href, pathname);
          return (
            <li key={section.href}>
              <Link
                href={section.href}
                // "page" on the section's own page; "true" on a page inside it (one order, say).
                aria-current={current ? (pathname === section.href ? "page" : "true") : undefined}
                className="flex min-h-11 items-center rounded-full px-4 font-display text-[1.02rem] font-semibold transition-colors hover:bg-white/70 aria-[current]:bg-aqua aria-[current]:shadow-[inset_0_0_0_2px_var(--color-pine)]"
              >
                {section.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
