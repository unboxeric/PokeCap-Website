import Link from "next/link";
import { cn } from "@/lib/utils";

interface StatusFilterProps {
  /** Names the group for screen readers, for example "Show sell requests". */
  label: string;
  options: readonly { href: string; label: string; current: boolean }[];
}

/** A row of links that narrow a list to one status. The chosen one is marked in words for screen readers too. */
export function StatusFilter({ label, options }: StatusFilterProps) {
  return (
    <nav aria-label={label} className="mb-4">
      <ul className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <li key={option.href}>
            <Link
              href={option.href}
              aria-current={option.current ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border-2 px-3.5 text-[0.95rem] font-bold no-underline transition-colors",
                option.current ? "border-pine bg-aqua" : "border-pine/30 bg-paper hover:border-pine",
              )}
            >
              {option.label}
              {option.current ? <span className="visually-hidden"> (showing)</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
