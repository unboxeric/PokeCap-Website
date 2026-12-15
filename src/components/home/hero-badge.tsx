import Link from "next/link";
import { MapPinIcon, SealCheckIcon } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import { Glass } from "@/components/ui/glass";
import { cn } from "@/lib/utils";
import type { NextShowBadge } from "./next-show-badge";
import styles from "./hero-badge.module.css";

// A 2rem corner is a full pill at the usual height, and stays tidy if the words wrap on a narrow phone.
const pill =
  "flex min-h-12 max-w-full items-center gap-2.5 rounded-[2rem] py-1.5 pr-5 pl-1.5 leading-tight no-underline shadow-sticker-sm";

function Mark({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-pine bg-butter"
    >
      {children}
    </span>
  );
}

/**
 * The Liquid Glass pill in the hero. It sits over the fanned cards, so the
 * glass has colour behind it to blur and bend.
 *
 * With a date on the schedule it says when and where the next show is and
 * links to the schedule. With none it says, truthfully, what PokeCap buys.
 * The words come from nextShowBadge() in next-show-badge.ts.
 */
export function HeroBadge({ show, className }: { show: NextShowBadge | null; className?: string }) {
  if (!show) {
    return (
      <Glass as="p" refract className={cn(pill, styles.badge, className)}>
        <Mark>
          <SealCheckIcon weight="fill" className="size-5" />
        </Mark>
        <span className="font-display font-semibold">We buy singles, sealed and graded</span>
      </Glass>
    );
  }

  return (
    <Glass
      as={Link}
      href="/schedule"
      refract
      className={cn(pill, styles.badge, "transition-[translate] duration-200 hover:-translate-y-0.5", className)}
    >
      <Mark>
        <MapPinIcon weight="fill" className="size-5" />
      </Mark>
      <span className="min-w-0">
        <span className="block text-[0.82rem] font-bold">{show.label}</span>
        {/* Plain text typed by the owner. It may wrap once; a very long place name is cut short after two lines. */}
        <time dateTime={show.startsOn} className="line-clamp-2 font-display font-semibold [overflow-wrap:anywhere]">
          {show.detail}
        </time>
        <span className="visually-hidden">. See the vending schedule</span>
      </span>
    </Glass>
  );
}
