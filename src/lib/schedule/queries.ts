import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { siteConfig } from "@/config/site";
import { safeHttpsHref } from "@/lib/admin/links";
import { isDevPreview } from "@/lib/env.server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { isUpcoming, todayIn } from "./dates";
import { sampleEvents } from "./sample";
import type { VendingEvent } from "./types";

/** Cache tag for the public schedule. Admin actions call updateTag(SCHEDULE_TAG) after a change. */
export const SCHEDULE_TAG = "schedule";

/** The columns a visitor may see. `published` is filtered on, never sent. */
const PUBLIC_COLUMNS = "id, title, venue, city, starts_on, ends_on, hours, details, link";

interface PublicEventRow {
  id: string;
  title: string;
  venue: string | null;
  city: string | null;
  starts_on: string;
  ends_on: string | null;
  hours: string | null;
  details: string | null;
  link: string | null;
}

export function toVendingEvent(row: PublicEventRow): VendingEvent {
  return {
    id: row.id,
    title: row.title,
    venue: row.venue,
    city: row.city,
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    hours: row.hours,
    details: row.details,
    // The database only accepts https links; check again, as strictly as the admin area does
    // (no sign-in details, a real website), before a visitor can click one.
    link: row.link?.startsWith("https://") ? safeHttpsHref(row.link) : null,
  };
}

export interface Schedule {
  /** The calendar date (YYYY-MM-DD) the list was worked out for, in the business time zone. */
  today: string;
  /** Published events that have not finished yet, soonest first. */
  events: VendingEvent[];
}

/**
 * The public schedule: published events that have not finished yet.
 *
 * Cached and shared by every visitor (it reads nothing from the request), so
 * the schedule page and the home page stay static. It refreshes about hourly,
 * which is how past events drop off, and immediately after an admin change.
 * With no database connected it returns an empty list: the pages then say
 * that no dates have been announced.
 */
export async function getSchedule(): Promise<Schedule> {
  "use cache";
  cacheLife("hours");
  cacheTag(SCHEDULE_TAG);

  const today = todayIn(siteConfig.timeZone);

  if (isDevPreview) {
    // Leave `published` behind: visitors only ever get the public fields.
    const events = sampleEvents(today)
      .filter((event) => event.published)
      .map(
        (event): VendingEvent => ({
          id: event.id,
          title: event.title,
          venue: event.venue,
          city: event.city,
          startsOn: event.startsOn,
          endsOn: event.endsOn,
          hours: event.hours,
          details: event.details,
          link: event.link,
        }),
      );
    return { today, events };
  }

  const supabase = getAdminSupabase();
  if (!supabase) return { today, events: [] };

  // Ask for a day's margin before "today", then decide precisely below,
  // so the answer does not depend on the database server's own time zone.
  const margin = new Date(`${today}T12:00:00Z`);
  margin.setUTCDate(margin.getUTCDate() - 1);
  const from = margin.toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("vending_events")
    .select(PUBLIC_COLUMNS)
    .eq("published", true)
    .or(`ends_on.gte.${from},and(ends_on.is.null,starts_on.gte.${from})`)
    .order("starts_on", { ascending: true })
    .order("title", { ascending: true })
    .order("id", { ascending: true })
    .limit(60);

  if (error) {
    console.error("[schedule] could not load events", { code: error.code, message: error.message });
    return { today, events: [] };
  }

  const events = (data as PublicEventRow[]).map(toVendingEvent).filter((event) => isUpcoming(event, today));
  return { today, events };
}

/** Just the events of getSchedule(). */
export async function listUpcomingEvents(): Promise<VendingEvent[]> {
  return (await getSchedule()).events;
}
