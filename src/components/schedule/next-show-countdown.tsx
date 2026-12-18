import type { VendingEvent } from "@/lib/schedule/types";
import { CountdownSticker } from "./countdown-sticker";

/**
 * A sticker that says how many days until the next show: "Next show in 9 days".
 * It is only drawn when a real, booked date exists (the upcoming events from
 * getSchedule()); with no event it renders nothing at all.
 *
 * `today` comes from the cached schedule, which can be a day old when the page
 * is opened, so the counting happens in the browser (countdown-sticker.tsx),
 * from the visitor's own date. Only the dates are passed on, because that is
 * all the sticker needs: the rest of each event stays out of the page's
 * JavaScript.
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
  if (events.length === 0) return null;
  const dates = events.map(({ startsOn, endsOn }) => ({ startsOn, endsOn }));
  return <CountdownSticker dates={dates} today={today} className={className} />;
}
