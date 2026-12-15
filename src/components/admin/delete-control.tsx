"use client";

import { useActionState, useRef } from "react";
import { HoldButton } from "@/components/ui/hold-button";
import { IDLE_FORM_STATE, type FormState } from "@/lib/forms/form-state";

interface DeleteControlProps {
  /** One of the delete actions in src/lib/admin/actions.ts. */
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** The id of the row to delete. */
  id: string;
  /** The question asked by the no-hold alternative, for example "Delete this message for good?". */
  question: string;
}

/**
 * Deleting for good. The owner presses and holds the button (or confirms in
 * two steps), so nothing is ever deleted by a stray click. When it works the
 * server sends them back to the list; when it does not, the reason is shown
 * under the button and read out.
 */
export function DeleteControl({ action, id, question }: DeleteControlProps) {
  const [state, formAction, pending] = useActionState(action, IDLE_FORM_STATE);
  const form = useRef<HTMLFormElement>(null);

  return (
    <form ref={form} action={formAction} className="flex flex-col items-start gap-2">
      <input type="hidden" name="id" value={id} />
      <HoldButton
        tone="berry"
        holdDuration={1500}
        pending={pending}
        pendingLabel="Deleting"
        completeLabel="Deleting"
        confirmQuestion={question}
        confirmLabel="Yes, delete for good"
        // The hold is the confirmation; sending the form is what actually deletes.
        onHoldComplete={() => form.current?.requestSubmit()}
      >
        Hold to delete for good
      </HoldButton>
      {state.status === "error" && !pending ? (
        <p role="alert" className="field-error max-w-[48ch]">
          {state.message ?? "That could not be deleted. Please try again."}
        </p>
      ) : null}
    </form>
  );
}
