import { DISPLAY_NAME_MAX } from "./schema";

/**
 * Reads what a profile row needs out of a Clerk user, in either of the two
 * shapes Clerk hands us: the webhook payload (snake_case) and the server
 * SDK's user object (camelCase). Pure, so it can be unit tested with fixtures.
 */

/** Mirrors the CHECK constraints on profiles.clerk_user_id and profiles.email. */
const USER_ID = /^[A-Za-z0-9_]{5,64}$/;
const EMAIL_MAX = 320;

/** What gets written to the profiles table for a new customer. */
export interface ProfileSeed {
  clerkUserId: string;
  email: string | null;
  displayName: string | null;
}

/** True for something shaped like a Clerk user ID ("user_2abc…"). */
export function isClerkUserId(value: unknown): value is string {
  return typeof value === "string" && USER_ID.test(value);
}

const clip = (value: string | null | undefined, max: number) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed.slice(0, max) : null;
};

/** "First Last", or the username when there is no name, or null. */
export function displayNameFrom(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
  username?: string | null,
): string | null {
  const full = [firstName, lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");
  return clip(full || username, DISPLAY_NAME_MAX);
}

/** The fields of a Clerk webhook "user" payload that we read. Everything else is ignored. */
export interface ClerkUserPayload {
  id: string;
  first_name: string | null;
  last_name: string | null;
  username: string | null;
  primary_email_address_id: string | null;
  email_addresses: { id: string; email_address: string }[];
}

/** The address the customer chose as their main one, falling back to the first on file. */
export function primaryEmailFromPayload(user: Pick<ClerkUserPayload, "primary_email_address_id" | "email_addresses">) {
  const addresses = user.email_addresses ?? [];
  const primary = addresses.find((address) => address.id === user.primary_email_address_id) ?? addresses[0];
  return clip(primary?.email_address, EMAIL_MAX);
}

/** Profile fields from a webhook payload, or null when the ID is not one we would store. */
export function profileSeedFromPayload(user: ClerkUserPayload): ProfileSeed | null {
  if (!isClerkUserId(user.id)) return null;
  return {
    clerkUserId: user.id,
    email: primaryEmailFromPayload(user),
    displayName: displayNameFrom(user.first_name, user.last_name, user.username),
  };
}

/** The fields of the server SDK's user object that we read. */
export interface ClerkUserLike {
  id: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  primaryEmailAddress: { emailAddress: string } | null;
  emailAddresses: { emailAddress: string }[];
}

export function profileSeedFromUser(user: ClerkUserLike): ProfileSeed | null {
  if (!isClerkUserId(user.id)) return null;
  return {
    clerkUserId: user.id,
    email: clip(user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress, EMAIL_MAX),
    displayName: displayNameFrom(user.firstName, user.lastName, user.username),
  };
}

/**
 * Clerk retries a webhook that failed, sometimes hours later. By then the
 * world may have moved on (the customer may even have deleted their account),
 * so a late delivery is treated more carefully than a fresh one.
 */
export const FRESH_EVENT_WINDOW_MS = 5 * 60 * 1000;

/** `timestamp` is the event time Clerk puts in the payload, in milliseconds. */
export function isFreshEvent(timestamp: unknown, now: number): boolean {
  return typeof timestamp === "number" && Number.isFinite(timestamp) && now - timestamp <= FRESH_EVENT_WINDOW_MS;
}
