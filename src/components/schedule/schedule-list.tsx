import type { CSSProperties } from "react";
import { siteConfig } from "@/config/site";
import type { VendingEvent } from "@/lib/schedule/types";
import { cn } from "@/lib/utils";
import { EventCard } from "./event-card";
import { groupByMonth } from "./event-dates";
import styles from "./schedule.module.css";

interface ScheduleListProps {
  /** Upcoming events, soonest first: `events` from getSchedule(). */
  events: readonly VendingEvent[];
  /** `today` from getSchedule(). */
  today: string;
  className?: string;
}

/** Only the first few cards wait their turn to pop in; a long list should not keep anyone waiting. */
const MAX_STAGGER = 5;

/**
 * The schedule as a list: one heading per month, one glass card per event.
 * Month headings are <h2>, event titles <h3>, so it belongs under a page's <h1>.
 * Hand it at least one event; the page shows ScheduleEmpty otherwise.
 */
export function ScheduleList({ events, today, className }: ScheduleListProps) {
  const months = groupByMonth(events, siteConfig.formatLocale);
  // How many cards come before each month, so the backdrops and the pop-in order run on from one month to the next.
  const cardsBefore = months.map((_, monthIndex) =>
    months.slice(0, monthIndex).reduce((count, earlier) => count + earlier.events.length, 0),
  );

  return (
    <div className={cn("flex flex-col gap-12", className)}>
      {months.map((month, monthIndex) => {
        const headingId = `schedule-${month.key}`;
        return (
          <section key={month.key} aria-labelledby={headingId}>
            <h2 id={headingId} className="display-md">
              {month.label}
            </h2>
            <ul className="mt-6 flex flex-col gap-8">
              {month.events.map((event, eventIndex) => {
                const index = cardsBefore[monthIndex] + eventIndex;
                return (
                  <li
                    key={event.id}
                    className={styles.settle}
                    style={{ "--settle-order": Math.min(index, MAX_STAGGER) } as CSSProperties}
                  >
                    <EventCard event={event} today={today} backdrop={index} headingLevel={3} />
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
