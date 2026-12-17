"use client";

import { Chip, type ChipTone } from "@/components/ui/chip";
import { eventMarker, MARKER_LABELS, type EventMarker as Marker } from "./event-dates";
import { useLiveToday } from "./use-live-today";

const tones: Record<Marker, ChipTone> = {
  finished: "paper",
  today: "butter",
  tomorrow: "butter",
  "this-weekend": "aqua",
  "this-week": "aqua",
};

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
 * can be up to a day old when someone opens it, so a label worked out when
 * the page was built could say "Tomorrow" on the day itself. The page's own
 * date is used first (so the label is there without JavaScript), and then
 * moved forward to the visitor's date if that is later. It is never moved
 * back, so a device whose clock is behind cannot undo a correct label.
 * useLiveToday does this, for the "Next show in 9 days" sticker and the home
 * page badge too, so all of them agree.
 */
export function EventMarker({ startsOn, endsOn, today, className }: EventMarkerProps) {
  const marker = eventMarker({ startsOn, endsOn }, useLiveToday(today));
  if (!marker) return null;

  return (
    <Chip tone={tones[marker]} className={className}>
      {MARKER_LABELS[marker]}
    </Chip>
  );
}
