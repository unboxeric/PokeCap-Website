import type { ZodError } from "zod";

/**
 * The value every form server action returns, consumed with useActionState.
 * Shared so all forms report success and errors the same way.
 */
/**
 * Why a submit did not go through, so the form can react without reading the
 * wording: "invalid" has fieldErrors to fix, "rate_limited" means wait,
 * "not_connected" means the database is not set up yet (demo mode) and
 * "failed" means something broke on our side.
 */
export type FormErrorCode = "invalid" | "rate_limited" | "not_connected" | "failed";

export interface FormState {
  status: "idle" | "success" | "error";
  /** Set on errors raised by the public forms. Optional, so older callers keep working. */
  code?: FormErrorCode;
  /** A sentence for the form-level status region. */
  message?: string;
  /** Per-field messages, keyed by input name. */
  fieldErrors?: Record<string, string>;
  /** Echo of submitted values, so a failed submit does not wipe the form. Never includes secrets. */
  values?: Record<string, string>;
}

export const IDLE_FORM_STATE: FormState = { status: "idle" };

/** First message per field from a zod error. */
export function fieldErrorsFrom(error: ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !(key in result)) result[key] = issue.message;
  }
  return result;
}

export function formError(message: string, extra: Partial<FormState> = {}): FormState {
  return { status: "error", message, ...extra };
}

export function formSuccess(message: string): FormState {
  return { status: "success", message };
}

/** The form-level sentence shown above a list of field errors. */
export const CHECK_FIELDS_MESSAGE = "Some of the details need another look before this can be sent.";

/** Field errors plus the values to put back in the form. */
export function formInvalid(fieldErrors: Record<string, string>, values?: Record<string, string>): FormState {
  return formError(CHECK_FIELDS_MESSAGE, { code: "invalid", fieldErrors, values });
}

/** Human wording for a rate-limit refusal. */
export function tooManyRequestsMessage(retryAfterSeconds: number): string {
  const minutes = Math.ceil(retryAfterSeconds / 60);
  return minutes <= 1
    ? "That was a lot of tries in a short time. Please wait a minute and try again."
    : `That was a lot of tries in a short time. Please try again in about ${minutes} minutes.`;
}
