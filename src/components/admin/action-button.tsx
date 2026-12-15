"use client";

import { useActionState, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { CircleNotchIcon } from "@phosphor-icons/react";
import { Button, type ButtonSize, type ButtonTone } from "@/components/ui/button";
import { IDLE_FORM_STATE, type FormState } from "@/lib/forms/form-state";
import { cn } from "@/lib/utils";

type Action = (previous: FormState, formData: FormData) => Promise<FormState>;

interface ActionFormProps {
  /** One of the server actions in src/lib/admin/actions.ts. */
  action: Action;
  /** Sent along with every button in the form, for example { id }. */
  fields: Readonly<Record<string, string>>;
  /** One or more <ActionSubmit> buttons, laid out however the page likes. */
  children: ReactNode;
  /** Where the result line sits relative to the buttons. */
  align?: "start" | "end";
  className?: string;
}

/**
 * A small form for one-click actions. The server's answer is shown right
 * under the buttons and read out, whether it worked ("Marked as read.") or
 * not ("The database is not connected..."). Works without JavaScript too: the
 * form then posts like any other.
 *
 * Put one or more <ActionSubmit> inside. Several buttons can share one form
 * (each sends its own name and value): the form, and so the place where the
 * answer is read out, stays on the page even when the answer changes which
 * buttons are offered (after "Mark as read", that button is gone).
 */
export function ActionForm({ action, fields, children, align = "start", className }: ActionFormProps) {
  const [state, formAction, pending] = useActionState(action, IDLE_FORM_STATE);
  const form = useRef<HTMLFormElement>(null);
  const sent = useRef(false);

  function ignoreWhileBusy(event: FormEvent<HTMLFormElement>) {
    // One go at a time. The buttons stay focusable and readable instead of being disabled.
    if (pending) event.preventDefault();
    else sent.current = true;
  }

  // If the button that was pressed is no longer offered, keyboard focus would fall back to the
  // top of the page. Put it on the first button still in this form instead.
  useEffect(() => {
    if (state.status === "idle" || !sent.current) return;
    sent.current = false;
    const active = document.activeElement;
    if (!active || active === document.body) form.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [state]);

  return (
    <form
      ref={form}
      action={formAction}
      onSubmit={ignoreWhileBusy}
      className={cn("flex flex-col gap-1", align === "end" ? "items-end text-right" : "items-start", className)}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children}
      {/* Always in the page, so the answer is announced when it arrives. */}
      <span
        role="status"
        className={cn(
          "max-w-[32ch] text-[0.9rem] font-semibold whitespace-normal text-leaf",
          state.status !== "success" && "visually-hidden",
        )}
      >
        {pending ? "" : state.status === "success" ? state.message : ""}
      </span>
      {state.status === "error" && !pending ? (
        <span role="alert" className="max-w-[32ch] text-[0.9rem] font-semibold whitespace-normal text-berry">
          {state.message ?? "That did not work. Please try again."}
        </span>
      ) : null}
    </form>
  );
}

interface ActionSubmitProps {
  /** The button's content: words, and an icon if you like. */
  children: ReactNode;
  /** Shown on the button while the server is working on this button's request. */
  pendingLabel: string;
  /** Sent with the form when this button is the one pressed, for example name="status" value="read". */
  name?: string;
  value?: string;
  tone?: ButtonTone;
  size?: ButtonSize;
  /** Extra words for screen readers after the label, such as which row the button belongs to. */
  context?: string;
}

/** A submit button for <ActionForm> that shows when its own request is on its way. */
export function ActionSubmit({
  children,
  pendingLabel,
  name,
  value,
  tone = "paper",
  size = "sm",
  context,
}: ActionSubmitProps) {
  const status = useFormStatus();
  // With several buttons in one form, only the one that was pressed says it is working.
  const busy = status.pending && (name === undefined || status.data?.get(name) === value);

  return (
    <Button type="submit" name={name} value={value} tone={tone} size={size} className={cn(busy && "cursor-progress")}>
      {busy ? (
        <>
          <CircleNotchIcon aria-hidden="true" weight="bold" className="size-4 animate-spin" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
      {context ? <span className="visually-hidden"> {context}</span> : null}
    </Button>
  );
}

interface ActionButtonProps extends Omit<ActionFormProps, "children">, Omit<ActionSubmitProps, "name" | "value"> {}

/** The usual case: an <ActionForm> with a single button. */
export function ActionButton({
  action,
  fields,
  align,
  className,
  children,
  pendingLabel,
  tone,
  size,
  context,
}: ActionButtonProps) {
  return (
    <ActionForm action={action} fields={fields} align={align} className={className}>
      <ActionSubmit pendingLabel={pendingLabel} tone={tone} size={size} context={context}>
        {children}
      </ActionSubmit>
    </ActionForm>
  );
}
