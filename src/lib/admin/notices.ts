/**
 * Short confirmations shown at the top of a list after an action sent the
 * owner back to it (after deleting something, say). The address carries only
 * a code ("?notice=event-deleted"); the words always come from this list, so
 * nothing typed into the address bar is ever shown on the page.
 *
 * Pure data, no "server-only" import.
 */

export interface Notice {
  tone: "success" | "info";
  message: string;
}

export const NOTICES = {
  "event-created-live": { tone: "success", message: "Saved. It is live on the schedule page." },
  "event-created-draft": {
    tone: "info",
    message: "Saved as a draft. It is not on the website until you publish it.",
  },
  "event-created-past": {
    tone: "info",
    message: "Saved. Its date has already passed, so it is not shown on the schedule page.",
  },
  "event-published": { tone: "success", message: "Published. It is live on the schedule page." },
  "event-published-past": {
    tone: "info",
    message: "Published, but its date has already passed, so it is not shown on the schedule page.",
  },
  "event-unpublished": { tone: "success", message: "Moved to drafts. It is no longer on the schedule page." },
  "event-deleted": { tone: "success", message: "Deleted. It is gone from the schedule page." },
  "sell-deleted": { tone: "success", message: "That sell request was deleted for good." },
  "message-deleted": { tone: "success", message: "That message was deleted for good." },
} as const satisfies Record<string, Notice>;

export type NoticeCode = keyof typeof NOTICES;

export function noticeFor(code: string | string[] | undefined): Notice | null {
  const key = Array.isArray(code) ? code[0] : code;
  return key && Object.hasOwn(NOTICES, key) ? NOTICES[key as NoticeCode] : null;
}
