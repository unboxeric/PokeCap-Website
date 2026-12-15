"use client";

import { useSyncExternalStore } from "react";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { siteConfig } from "@/config/site";
import { todayIn } from "@/lib/schedule/dates";
import { eventMarker, MARKER_LABELS, type EventMarker as Marker } from "./event-dates";

const tones: Record<Marker, ChipTone> = {
  finished: "paper",
  today: "butter",
  tomorrow: "butter",
  "this-weekend": "aqua",
  "this-week": "aqua",
};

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

interface EventMarkerProps {
  startsOn: string;
  endsOn: string | null;
  /** The date (YYYY-MM-DD) the page was built for, from getSchedule(). */
  today: string;
  className?: string;
}

/**
 * The little "Today", "Tomorrow" or "This weekend" label on a schedule card.
 * It shows nothing for an event that is further away.
 *
 * Why this runs in the browser: the schedule page is built ahead of time and
 * can be a few hours old when someone opens it, so a label worked out when
 * the page was built could say "Tomorrow" on the day itself. The page's own
 * date is used first (so the label is there without JavaScript), and then
 * moved forward to the visitor's date if that is later. It is never moved
 * back, so a device whose clock is behind cannot undo a correct label.
 */
export function EventMarker({ startsOn, endsOn, today, className }: EventMarkerProps) {
  const liveToday = useSyncExternalStore(
    subscribe,
    () => browserToday() ?? today,
    () => today,
  );
  const marker = eventMarker({ startsOn, endsOn }, liveToday > today ? liveToday : today);
  if (!marker) return null;

  return (
    <Chip tone={tones[marker]} className={className}>
      {MARKER_LABELS[marker]}
    </Chip>
  );
}
