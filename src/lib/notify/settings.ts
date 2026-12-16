/**
 * Whether email notices are switched on, worked out from the settings.
 * Pure function, no "server-only" import: src/lib/notify/send.ts passes in the
 * values from src/lib/env.server.ts.
 */

export interface NoticeSettings {
  apiKey: string;
  /** The owner's address. */
  to: string;
  /** The sender shown on the email. */
  from: string;
}

/**
 * Resend's shared test sender. It works with no domain set up, but can only
 * deliver to the address the Resend account was opened with, which is fine
 * for notices to the owner.
 */
export const DEFAULT_SENDER = "PokeCap <onboarding@resend.dev>";

/** An everyday address: no spaces, commas, angle brackets or line breaks. */
const PLAIN_EMAIL = /^[A-Za-z0-9._+'-]{1,64}@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
/** "Name <address>" or a bare address, on one line. */
const SENDER = /^(?:[^<>\p{Cc}]{1,80} <[^<>\s]{3,320}>|[^<>\s]{3,320})$/u;

/**
 * The settings to send with, or null when notices are off: either value
 * missing, or an owner address or sender that does not look right. Null is
 * the normal state of a new site, not an error.
 */
export function noticeSettings(values: {
  apiKey: string | undefined;
  to: string | undefined;
  from: string | undefined;
}): NoticeSettings | null {
  const apiKey = values.apiKey?.trim();
  const to = values.to?.trim();
  if (!apiKey || !to || !PLAIN_EMAIL.test(to)) return null;
  const from = values.from?.trim();
  return { apiKey, to, from: from && SENDER.test(from) ? from : DEFAULT_SENDER };
}
