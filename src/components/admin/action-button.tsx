"use client";

import { useActionState, type FormEvent, type ReactNode } from "react";
import { CircleNotchIcon } from "@phosphor-icons/react";
import { Button, type ButtonSize, type ButtonTone } from "@/components/ui/button";
import { IDLE_FORM_STATE, type FormState } from "@/lib/forms/form-state";
import { cn } from "@/lib/utils";

interface ActionButtonProps {
  /** One of the server actions in src/lib/admin/actions.ts. */
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** Sent along with the click, for example { id, published: "true" }. */
  fields: Readonly<Record<string, string>>;
  /** The button's content: words, and an icon if you like. */
  children: ReactNode;
  /** Shown on the button while the server is working. */
  pendingLabel: string;
  tone?: ButtonTone;
  size?: ButtonSize;
  /** Extra words for screen readers after the label, such as which row the button belongs to. */
  context?: string;
  /** Where the result line sits relative to the button. */
  align?: "start" | "end";
  className?: string;
}

/**
 * A one-click action: a small form around a single button. The server's
 * answer is shown right under the button and read out, whether it worked
 * ("Marked as read.") or not ("The database is not connected...").
 * Works without JavaScript too: the form then posts like any other.
 */
export function ActionButton({
  action,
  fields,
  children,
  pendingLabel,
  tone = "paper",
  size = "sm",
  context,
  align = "start",
  className,
}: ActionButtonProps) {
  const [state, formAction, pending] = useActionState(action, IDLE_FORM_STATE);

  function ignoreWhileBusy(event: FormEvent<HTMLFormElement>) {
    // One go at a time. The button stays focusable and readable instead of being disabled.
    if (pending) event.preventDefault();
  }

  return (
    <form
      action={formAction}
      onSubmit={ignoreWhileBusy}
      className={cn("flex flex-col gap-1", align === "end" ? "items-end text-right" : "items-start", className)}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button type="submit" tone={tone} size={size} className={cn(pending && "cursor-progress")}>
        {pending ? (
          <>
            <CircleNotchIcon aria-hidden="true" weight="bold" className="size-4 animate-spin" />
            {pendingLabel}
          </>
        ) : (
          children
        )}
        {context ? <span className="visually-hidden"> {context}</span> : null}
      </Button>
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
