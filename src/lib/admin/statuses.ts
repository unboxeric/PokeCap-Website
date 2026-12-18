/**
 * The steps a sell request and a contact message move through, with the
 * words the admin area shows for each. The keys are the values of the
 * database enums `submission_status` and `message_status`
 * (supabase/migrations/20261215000000_initial_schema.sql): keep them in step.
 *
 * Pure data, no "server-only" import.
 */

export const SUBMISSION_STATUSES = ["new", "reviewing", "offer_sent", "accepted", "declined", "completed"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const MESSAGE_STATUSES = ["new", "read", "archived"] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

/** Colour family of a status badge. The badge always carries the words too. */
export type BadgeTone = "paper" | "aqua" | "butter" | "caramel" | "leaf" | "berry";

interface StatusInfo {
  label: string;
  /** One line for the owner on what the step means. */
  hint: string;
  tone: BadgeTone;
}

export const SUBMISSION_STATUS_INFO: Record<SubmissionStatus, StatusInfo> = {
  new: { label: "New", hint: "Just arrived. Nobody has looked at it yet.", tone: "butter" },
  reviewing: { label: "Reviewing", hint: "You are looking through what they sent.", tone: "aqua" },
  offer_sent: { label: "Offer sent", hint: "You have emailed them an offer.", tone: "caramel" },
  accepted: { label: "Accepted", hint: "They said yes to your offer.", tone: "leaf" },
  declined: { label: "Declined", hint: "It did not go ahead.", tone: "berry" },
  completed: { label: "Completed", hint: "Cards received and paid for.", tone: "paper" },
};

export const MESSAGE_STATUS_INFO: Record<MessageStatus, StatusInfo> = {
  new: { label: "New", hint: "Not read yet.", tone: "butter" },
  read: { label: "Read", hint: "You have read it.", tone: "aqua" },
  archived: { label: "Archived", hint: "Dealt with and put away.", tone: "paper" },
};

export function isSubmissionStatus(value: unknown): value is SubmissionStatus {
  return typeof value === "string" && (SUBMISSION_STATUSES as readonly string[]).includes(value);
}

export function isMessageStatus(value: unknown): value is MessageStatus {
  return typeof value === "string" && (MESSAGE_STATUSES as readonly string[]).includes(value);
}

/** The label for a stored status, or the raw value if the database holds one this file does not know. */
export function submissionStatusLabel(value: string): string {
  return isSubmissionStatus(value) ? SUBMISSION_STATUS_INFO[value].label : value;
}

export function messageStatusLabel(value: string): string {
  return isMessageStatus(value) ? MESSAGE_STATUS_INFO[value].label : value;
}
