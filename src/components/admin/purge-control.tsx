"use client";

import { useActionState, useRef } from "react";
import { BroomIcon } from "@phosphor-icons/react";
import { HoldButton } from "@/components/ui/hold-button";
import { PURGE_CONFIRMATION } from "@/lib/admin/retention";
import { IDLE_FORM_STATE, type FormState } from "@/lib/forms/form-state";
import { cn } from "@/lib/utils";

interface PurgeControlProps {
  /** deleteSubmissionsPastRetention from src/lib/admin/data-actions.ts. */
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** "two years", from the retention sentence in src/config/site.ts. */
  periodLabel: string;
}

/**
 * The one button that clears out old submissions. The owner presses and holds
 * it (or confirms in two steps), so a stray click never deletes anything. The
 * server decides what is old; this only says "yes, go ahead". The answer
 * (how many were deleted, or why nothing was) stays under the button and is
 * read out.
 */
export function PurgeControl({ action, periodLabel }: PurgeControlProps) {
  const [state, formAction, pending] = useActionState(action, IDLE_FORM_STATE);
  const form = useRef<HTMLFormElement>(null);
  const success = state.status === "success" && !pending;

  return (
    <form ref={form} action={formAction} className="flex flex-col items-start gap-2">
      <input type="hidden" name="confirm" value={PURGE_CONFIRMATION} />
      <HoldButton
        tone="berry"
        icon={BroomIcon}
        holdDuration={1800}
        pending={pending}
        pendingLabel="Deleting"
        completeLabel="Deleting"
        confirmQuestion={`Delete every submission older than ${periodLabel}, for good?`}
        confirmLabel="Yes, delete them"
        // The hold is the confirmation; sending the form is what actually deletes.
        onHoldComplete={() => form.current?.requestSubmit()}
      >
        {/* The label cannot wrap, so a phone shows the short form; screen readers always hear all of it. */}
        Hold to delete<span className="max-sm:sr-only"> old submissions</span>
      </HoldButton>
      {/* Always in the page, so the answer is announced when it arrives. */}
      <p role="status" className={cn("max-w-[52ch] font-semibold text-leaf", !success && "visually-hidden")}>
        {success ? state.message : ""}
      </p>
      {state.status === "error" && !pending ? (
        <p role="alert" className="field-error max-w-[52ch]">
          {state.message ?? "Nothing was deleted. Please try again."}
        </p>
      ) : null}
    </form>
  );
}
