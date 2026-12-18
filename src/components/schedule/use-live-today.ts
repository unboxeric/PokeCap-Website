import { useSyncExternalStore } from "react";
import { siteConfig } from "@/config/site";
import { todayIn } from "@/lib/schedule/dates";

/** Nothing to listen to: the date is read once, when the page wakes up in the browser. */
const subscribe = () => () => {};

/** Today's date in the business time zone, read from the visitor's own clock. */
function browserToday(): string | null {
  try {
    return todayIn(siteConfig.timeZone);
  } catch {
    // A very old browser that does not know the time zone: keep the page's own date.
    return null;
  }
}

/**
 * The date (YYYY-MM-DD) that "Today", "Tomorrow" and "in 9 days" are counted
 * from. For Client Components only.
 *
 * Why: the pages that show the schedule are built ahead of time from the
 * cached getSchedule(), so the first visitor after a quiet night can get a
 * copy built the evening before. The page's own date (`today`, from
 * getSchedule()) is used first, so the words are there without JavaScript,
 * and is then moved forward to the visitor's date if that is later. It is
 * never moved back, so a device whose clock is behind cannot undo a correct
 * label. Every date label on the site uses this, so they always agree.
 */
export function useLiveToday(today: string): string {
  const live = useSyncExternalStore(
    subscribe,
    () => browserToday() ?? today,
    () => today,
  );
  return live > today ? live : today;
}
