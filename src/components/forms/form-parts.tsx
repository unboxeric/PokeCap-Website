"use client";

import type { MouseEvent, ReactNode } from "react";
import { CheckCircleIcon, CircleNotchIcon, InfoIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { siteConfig } from "@/config/site";
import { Button, type ButtonTone } from "@/components/ui/button";
import type { FormState } from "@/lib/forms/form-state";
import { cn, plural } from "@/lib/utils";

/** The pieces the contact and sell-to-us forms share. */

export interface FormFieldRef {
  /** Input name, as used in FormState.fieldErrors. */
  name: string;
  /** The input's id, so the error summary can link to it. */
  id: string;
}

type FocusRef = (element: HTMLElement | null) => void;

/**
 * Server messages name the contact address in plain text. This turns that
 * address into a real email link, without ever treating the message as HTML.
 */
export function WithEmailLink({ text, linkClassName }: { text: string; linkClassName?: string }) {
  const email = siteConfig.contact.email;
  const parts = text.split(email);
  return (
    <>
      {parts.map((part, index) => (
        <span key={index}>
          {index > 0 ? (
            <a className={cn("link [overflow-wrap:anywhere]", linkClassName)} href={`mailto:${email}`}>
              {email}
            </a>
          ) : null}
          {part}
        </span>
      ))}
    </>
  );
}

/**
 * What went wrong, at the top of the form. After a failed submit it receives
 * keyboard focus, and each problem links to the field it belongs to.
 */
export function ErrorSummary({
  state,
  fields,
  focusRef,
}: {
  state: FormState;
  fields: readonly FormFieldRef[];
  focusRef: FocusRef;
}) {
  if (state.status !== "error") return null;

  const fieldErrors = state.fieldErrors ?? {};
  const problems = fields.filter((field) => fieldErrors[field.name]);

  function goToField(event: MouseEvent<HTMLAnchorElement>, id: string) {
    const field = document.getElementById(id);
    if (!field) return; // fall back to the plain #link
    event.preventDefault();
    field.focus();
  }

  return (
    <div
      ref={focusRef}
      tabIndex={-1}
      // Without JavaScript the page reloads at the top after a submit. This asks the browser to jump to the result.
      autoFocus
      className="mb-6 scroll-mt-28 rounded-2xl border-[length:var(--outline-width)] border-berry bg-berry-soft p-4 sm:p-5"
    >
      <div role="alert" className="flex gap-3">
        <WarningCircleIcon aria-hidden="true" weight="fill" className="mt-0.5 size-6 shrink-0 text-berry" />
        <div className="min-w-0">
          {problems.length > 0 ? (
            <>
              <h3 className="display-sm">
                {problems.length === 1
                  ? "One field needs another look"
                  : `${plural(problems.length, "field")} need another look`}
              </h3>
              <ul className="mt-2 flex flex-col gap-1">
                {problems.map((field) => (
                  <li key={field.name}>
                    <a
                      className="link inline-flex min-h-11 items-center decoration-berry"
                      href={`#${field.id}`}
                      onClick={(event) => goToField(event, field.id)}
                    >
                      {fieldErrors[field.name]}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <h3 className="display-sm">This was not sent</h3>
              <p className="mt-1">
                <WithEmailLink text={state.message ?? "Something went wrong. Please try again."} />
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Replaces the form once the server has confirmed the submit. Announced, and focused. */
export function FormSuccess({
  title,
  message,
  focusRef,
  children,
}: {
  title: string;
  message?: string;
  focusRef: FocusRef;
  children?: ReactNode;
}) {
  return (
    <div
      ref={focusRef}
      tabIndex={-1}
      // As in ErrorSummary: lands the reader on the result when the page was submitted without JavaScript.
      autoFocus
      role="status"
      className="scroll-mt-28 rounded-2xl border-[length:var(--outline-width)] border-leaf bg-leaf-soft p-5 sm:p-6"
    >
      <div className="flex gap-3">
        <CheckCircleIcon aria-hidden="true" weight="fill" className="mt-0.5 size-7 shrink-0 text-leaf" />
        <div className="min-w-0">
          <h3 className="display-sm">{title}</h3>
          {message ? <p className="mt-1">{message}</p> : null}
        </div>
      </div>
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}

/** Shown above a form while the database is not set up, so nobody types a long message for nothing. */
export function NotConnectedNotice({ what }: { what: string }) {
  const email = siteConfig.contact.email;
  return (
    <p role="note" className="mb-6 flex gap-3 rounded-2xl border-2 border-caramel-deep bg-butter p-4">
      <InfoIcon aria-hidden="true" weight="fill" className="mt-0.5 size-6 shrink-0 text-caramel-deep" />
      <span className="min-w-0">
        <strong>This form is not connected yet.</strong> You can try it out, but {what}. Until it is switched on, please
        email{" "}
        <a className="link [overflow-wrap:anywhere]" href={`mailto:${email}`}>
          {email}
        </a>
        .
      </span>
    </p>
  );
}

/**
 * Submit button with a visible and announced "working" state. It is never
 * disabled: a disabled button drops keyboard focus and fades its label. The
 * form ignores extra submits while one is in flight instead.
 */
export function SubmitButton({
  pending,
  label,
  pendingLabel,
  pendingAnnouncement,
  tone = "lagoon",
  size = "lg",
  className,
}: {
  pending: boolean;
  label: string;
  /** Short wording shown on the button while the form is being sent. */
  pendingLabel: string;
  /** Fuller wording read out by screen readers at the same moment. */
  pendingAnnouncement: string;
  tone?: ButtonTone;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <>
      <Button type="submit" tone={tone} size={size} className={cn(pending && "cursor-progress", className)}>
        {pending ? <CircleNotchIcon aria-hidden="true" weight="bold" className="size-5 animate-spin" /> : null}
        {pending ? pendingLabel : label}
      </Button>
      <span role="status" className="visually-hidden">
        {pending ? pendingAnnouncement : ""}
      </span>
    </>
  );
}

/**
 * "Send another" after a success. With JavaScript it swaps in a fresh form on
 * the spot; without, it is a plain form that reloads the page, which does the
 * same job.
 */
export function StartOverButton({
  path,
  label,
  onStartOver,
}: {
  path: string;
  label: string;
  onStartOver: () => void;
}) {
  return (
    <form
      action={path}
      method="get"
      onSubmit={(event) => {
        event.preventDefault();
        onStartOver();
      }}
    >
      <Button type="submit" tone="paper">
        {label}
      </Button>
    </form>
  );
}
