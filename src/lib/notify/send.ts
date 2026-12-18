import "server-only";
import { after } from "next/server";
import { publicEnv, serverEnv } from "@/lib/env.server";
import { buildOwnerNotice, type NoticeForm } from "./owner-notice";
import { noticeSettings, type NoticeSettings } from "./settings";

/**
 * Emails the owner a short notice when a form has been saved, through
 * Resend's HTTP API (plain fetch, no package).
 *
 * The visitor must never wait for, or be let down by, this email:
 *   - it is sent with after(), once the answer has gone back to the visitor;
 *   - it gives up after a few seconds;
 *   - nothing here throws, and a failure is logged as a short code only
 *     (never the visitor's name, address or words, never the API key).
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const TIMEOUT_MS = 5_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The settings to send with, or null when notices are not switched on. Never returns the key to a page. */
function currentSettings(): NoticeSettings | null {
  return noticeSettings({ apiKey: serverEnv.resendApiKey, to: serverEnv.notifyEmail, from: serverEnv.notifyFrom });
}

/** Yes or no only, for the Setup page. */
export function ownerNoticesEnabled(): boolean {
  return currentSettings() !== null;
}

export interface SavedSubmission {
  form: NoticeForm;
  /** The id of the saved row, when the database sent it back. */
  id: string | null;
  /** As cleaned by the form schema. Untrusted: goes into the email body only. */
  name: string;
  email: string;
}

/**
 * Call after a submission has been saved. Returns straight away; the email,
 * if notices are switched on, goes out after the response.
 */
export function notifyOwner(submission: SavedSubmission): void {
  const settings = currentSettings();
  if (!settings) return;
  try {
    after(() => sendOwnerNotice(settings, submission));
  } catch {
    // after() only throws outside a request (a script or a test). Nothing to tell the visitor.
    console.error("[notify] owner email not sent", { reason: "no_request" });
  }
}

/** Sends one notice. Resolves whatever happens. */
export async function sendOwnerNotice(settings: NoticeSettings, submission: SavedSubmission): Promise<void> {
  const notice = buildOwnerNotice({ ...submission, siteUrl: publicEnv.siteUrl });
  const headers: Record<string, string> = {
    Authorization: `Bearer ${settings.apiKey}`,
    "Content-Type": "application/json",
  };
  // Lets Resend drop a repeat of the same notice. Built from our own row id only.
  if (submission.id && UUID.test(submission.id)) headers["Idempotency-Key"] = `pokecap-${submission.form}-${submission.id}`;

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers,
      // Plain text only: no "html" field, so nothing a visitor typed is ever read as markup.
      body: JSON.stringify({ from: settings.from, to: [settings.to], subject: notice.subject, text: notice.text }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!response.ok) {
      // The status code says enough (401 wrong key, 403 sender not allowed, 422 bad address, 429 too many).
      // The response body is not logged: it can repeat the addresses.
      console.error("[notify] owner email not sent", { form: submission.form, status: response.status });
    }
  } catch (error) {
    // By name, not instanceof: a DOMException is not an Error in every runtime.
    const name = typeof error === "object" && error !== null ? (error as { name?: unknown }).name : undefined;
    const reason = name === "TimeoutError" || name === "AbortError" ? "timeout" : "network";
    console.error("[notify] owner email not sent", { form: submission.form, reason });
  }
}
