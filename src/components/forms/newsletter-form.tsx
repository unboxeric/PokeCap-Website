"use client";

import { useId } from "react";
import Link from "next/link";
import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { track } from "@/lib/analytics/track";
import { subscribeToNewsletter } from "@/lib/forms/actions";
import { FORM_LIMITS, NEWSLETTER_FIELDS } from "@/lib/forms/schemas";
import { quickEmailProblem } from "@/lib/forms/form-data";
import { cn } from "@/lib/utils";
import { SubmitButton, WithEmailLink } from "./form-parts";
import { Honeypot } from "./honeypot";
import { useFormSubmission } from "./use-form-submission";

interface NewsletterFormProps {
  /** Where on the site this copy of the form sits, saved with the sign-up ("footer", "home", ...). */
  source?: string;
  /** "light" sits on the pale page backgrounds, "dark" on the dark footer. */
  tone?: "light" | "dark";
  className?: string;
}

/**
 * Newsletter sign-up: one email field and a button. It brings its own label
 * and consent line but no heading, so the place that uses it can title it.
 * Works without JavaScript.
 */
export function NewsletterForm({ source = "footer", tone = "light", className }: NewsletterFormProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const dark = tone === "dark";
  // On the dark footer, links need a pale underline and a pale focus ring to stay visible.
  const darkLink = dark ? "decoration-aqua hover:decoration-white focus-visible:outline-aqua" : undefined;

  const { state, values, formAction, pending, handleSubmit, focusResultRef } = useFormSubmission({
    action: subscribeToNewsletter,
    fieldNames: NEWSLETTER_FIELDS,
    validate: (submitted) => {
      const problem = quickEmailProblem(submitted.email);
      return problem ? { email: problem } : null;
    },
    onSuccess: () => track("newsletter_subscribed", { source }),
  });

  if (state.status === "success") {
    return (
      <p
        ref={focusResultRef}
        tabIndex={-1}
        role="status"
        className={cn("flex items-start gap-2 font-bold", dark ? "text-paper" : "text-ink", className)}
      >
        <CheckCircleIcon
          aria-hidden="true"
          weight="fill"
          className={cn("mt-0.5 size-6 shrink-0", dark ? "text-aqua" : "text-leaf")}
        />
        {state.message}
      </p>
    );
  }

  // One field, so one message: the field's own problem, or why the sign-up did not go through.
  const fieldError = state.fieldErrors?.email;
  const error = state.status === "error" ? (fieldError ?? state.message) : undefined;

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className={cn("relative", className)}>
      <input type="hidden" name="source" value={source} />
      <label htmlFor={id} className="field-label">
        Email address
      </label>
      <div className="flex flex-wrap gap-x-2 gap-y-3">
        <input
          ref={focusResultRef}
          id={id}
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={FORM_LIMITS.email}
          defaultValue={values.email}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={error ? `${errorId} ${hintId}` : hintId}
          // text-ink matters: on the dark footer the inherited text colour is pale, and would vanish on the pale input.
          className={cn("input min-w-[11rem] flex-1 basis-[12rem] text-ink", dark && "border-paper")}
        />
        <SubmitButton
          pending={pending}
          label="Sign up"
          pendingLabel="Signing up"
          pendingAnnouncement="Signing you up"
          tone="aqua"
          size="md"
          className={cn("min-h-12", dark && "focus-visible:outline-aqua")}
        />
      </div>

      {/* Always in the page, so screen readers announce the message when it appears. */}
      <p
        id={errorId}
        role="alert"
        hidden={!error}
        className={cn("mt-2 flex items-start gap-1.5 text-[0.95rem] font-semibold", dark ? "text-paper" : "text-berry")}
      >
        <WarningCircleIcon aria-hidden="true" weight="fill" className="mt-0.5 size-5 shrink-0" />
        <span className="min-w-0">{error ? <WithEmailLink text={error} linkClassName={darkLink} /> : null}</span>
      </p>

      <p id={hintId} className={cn("mt-2 text-[0.9rem]", dark ? "text-white/80" : "text-ink-soft")}>
        By signing up you agree to get emails from PokeCap. You can unsubscribe at any time.{" "}
        <Link href="/privacy" className={cn("link", darkLink)}>
          Privacy
        </Link>
      </p>

      <Honeypot />
    </form>
  );
}
