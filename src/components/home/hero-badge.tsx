"use client";

import Link from "next/link";
import { MapPinIcon, SealCheckIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useLiveToday } from "@/components/schedule/use-live-today";
import { Glass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import { isUpcoming } from "@/lib/schedule/dates";
import type { VendingEvent } from "@/lib/schedule/types";
import { cn } from "@/lib/utils";
import { nextShowBadge } from "./next-show-badge";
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
 *
 * Why this runs in the browser: the home page is built ahead of time from
 * the cached schedule and can be a day old when someone opens it. The badge
 * works its words out for the visitor's own date (useLiveToday), the same way
 * the "Today" labels on the schedule cards do, so on a show's first day it
 * says "At a show now" rather than "Next show", and a show that has finished
 * by then is skipped.
 */
export function HeroBadge({
  events,
  today,
  className,
}: {
  /** The upcoming events from getSchedule(), soonest first. */
  events: readonly VendingEvent[];
  /** The date (YYYY-MM-DD) that list was worked out for. */
  today: string;
  className?: string;
}) {
  const liveToday = useLiveToday(today);
  const show = nextShowBadge(
    events.filter((event) => isUpcoming(event, liveToday)),
    liveToday,
    siteConfig.formatLocale,
  );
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
