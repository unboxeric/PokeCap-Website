import { CalendarStarIcon } from "@phosphor-icons/react/dist/ssr";
import { ActionCountUp } from "@/components/motion/action-count-up";
import type { VendingEvent } from "@/lib/schedule/types";
import { cn } from "@/lib/utils";
import { daysUntil } from "./event-dates";

/**
 * A sticker that says how many days until the next show: "Next show in 9 days".
 * It is only drawn when a real, booked date exists (the first upcoming event
 * from getSchedule()); with no event it renders nothing at all.
 *
 * `today` comes from the cached schedule, so the number is right for the day
 * the page was last built (it refreshes at least hourly).
 */
export function NextShowCountdown({
  events,
  today,
  className,
}: {
  events: readonly VendingEvent[];
  today: string;
  className?: string;
}) {
  const next = events[0];
  if (!next) return null;
  const days = daysUntil(next, today);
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
