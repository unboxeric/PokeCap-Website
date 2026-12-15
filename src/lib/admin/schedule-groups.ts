import { isUpcoming, lastDay } from "@/lib/schedule/dates";
import type { AdminVendingEvent } from "@/lib/schedule/types";

/**
 * Sorts the schedule into the three lists the admin page shows.
 * Pure function, no "server-only" import.
 */
export interface EventGroups {
  /** Published and not finished yet, soonest first. This is what visitors see. */
  upcoming: AdminVendingEvent[];
  /** Not published, soonest first, whatever their date. */
  drafts: AdminVendingEvent[];
  /** Published and finished, most recent first. */
  past: AdminVendingEvent[];
}

export function groupEvents(events: readonly AdminVendingEvent[], today: string): EventGroups {
  const byStart = (a: AdminVendingEvent, b: AdminVendingEvent) => a.startsOn.localeCompare(b.startsOn);
  return {
    upcoming: events.filter((event) => event.published && isUpcoming(event, today)).sort(byStart),
    drafts: events.filter((event) => !event.published).sort(byStart),
    past: events
      .filter((event) => event.published && !isUpcoming(event, today))
      .sort((a, b) => lastDay(b).localeCompare(lastDay(a))),
  };
}

/** Whether visitors can see an entry on the schedule page right now. */
export function isLive(event: { published: boolean; startsOn: string; endsOn: string | null }, today: string): boolean {
  return event.published && isUpcoming(event, today);
}
