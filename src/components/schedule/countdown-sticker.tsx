"use client";

import { CalendarStarIcon } from "@phosphor-icons/react";
import { ActionCountUp } from "@/components/motion/action-count-up";
import { isUpcoming } from "@/lib/schedule/dates";
import type { VendingEvent } from "@/lib/schedule/types";
import { cn } from "@/lib/utils";
import { daysUntil } from "./event-dates";
import { useLiveToday } from "./use-live-today";

/**
 * The sticker drawn by NextShowCountdown (next-show-countdown.tsx), which
 * hands it the dates of the upcoming shows, soonest first.
 *
 * It counts from the visitor's own date when that is later than the date the
 * cached page was built for (useLiveToday), the same way the "Today" and
 * "Tomorrow" labels on the cards do, so the sticker and the cards always
 * agree. A show that has finished by then is skipped, and with none left it
 * renders nothing.
 */
export function CountdownSticker({
  dates,
  today,
  className,
}: {
  dates: readonly Pick<VendingEvent, "startsOn" | "endsOn">[];
  /** The date (YYYY-MM-DD) the page was built for, from getSchedule(). */
  today: string;
  className?: string;
}) {
  const liveToday = useLiveToday(today);
  const next = dates.find((show) => isUpcoming(show, liveToday));
  if (!next) return null;
  const days = daysUntil(next, liveToday);
  if (days === null) return null;

  return (
    <p
      className={cn(
        "sticker sticker-flat inline-flex items-center gap-3 rounded-full bg-butter py-2 pr-5 pl-2 font-bold",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-10 place-items-center rounded-full border-[length:var(--outline-width)] border-pine bg-paper"
      >
        <CalendarStarIcon weight="duotone" className="size-6 text-teal-deep" />
      </span>
      {days === 0 ? (
        <span>Our next show is on today</span>
      ) : days === 1 ? (
        <span>Our next show is tomorrow</span>
      ) : (
        <span>
          Next show in <ActionCountUp value={days} className="font-display text-[1.25em]" /> days
        </span>
      )}
    </p>
  );
}
