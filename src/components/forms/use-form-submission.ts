"use client";

import { startTransition, useActionState, useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { formValues } from "@/lib/forms/form-data";
import { IDLE_FORM_STATE, formInvalid, type FormState } from "@/lib/forms/form-state";

const NO_VALUES: Record<string, string> = {};

type FormAction = (previous: FormState, formData: FormData) => Promise<FormState>;

interface FormSubmissionOptions {
  /** The server action that receives the form. */
  action: FormAction;
  /** Input names, used to read the values for the instant check and for analytics. */
  fieldNames: readonly string[];
  /**
   * Optional instant check in the browser. Return one message per field, or
   * null when everything looks fine. The server validates again regardless.
   */
  validate?: (values: Record<string, string>) => Record<string, string> | null;
  /** Runs once when the server confirms a submit. Values are null if the page was submitted without JavaScript. */
  onSuccess?: (values: Record<string, string> | null) => void;
}

/**
 * Shared behaviour of the public forms.
 *
 * - Without JavaScript the browser posts the form straight to the server
 *   action (`<form action={formAction}>`), and the page comes back with the
 *   result and the submitted values filled in.
 * - With JavaScript, `handleSubmit` sends the same data itself. That keeps
 *   what the visitor typed in place (React otherwise clears a form after its
 *   action runs) and lets obvious slips be caught without a round trip.
 * - After every result, keyboard focus moves to the element given
 *   `focusResultRef` (the error summary or the success message), so screen
 *   reader and keyboard users land on what happened.
 */
export function useFormSubmission({ action, fieldNames, validate, onSuccess }: FormSubmissionOptions) {
  const [serverState, formAction, pending] = useActionState(action, IDLE_FORM_STATE);

  // What the browser itself has to say: an instant validation result, or
  // "idle" to hide the previous answer while a new submit is on its way.
  const [localState, setLocalState] = useState<FormState | null>(null);
  const [seenServerState, setSeenServerState] = useState(serverState);
  if (serverState !== seenServerState) {
    // A fresh answer from the server replaces whatever was shown locally.
    setSeenServerState(serverState);
    setLocalState(null);
  }
  const state = localState ?? serverState;
  // What the server sent back after a failed submit. Only matters when the
  // page was submitted without JavaScript; otherwise the inputs still hold it.
  const values = serverState.values ?? NO_VALUES;

  const resultElement = useRef<HTMLElement | null>(null);
  const submittedValues = useRef<Record<string, string> | null>(null);

  useEffect(() => {
    if (state.status !== "idle") resultElement.current?.focus();
  }, [state]);

  const reportSuccess = useEffectEvent(() => onSuccess?.(submittedValues.current));
  useEffect(() => {
    if (serverState.status === "success") reportSuccess();
  }, [serverState]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return; // one submit at a time; the button stays focusable and readable

    const formData = new FormData(event.currentTarget);
    const values = formValues(formData, fieldNames);
    const fieldErrors = validate?.(values) ?? null;
    if (fieldErrors) {
      setLocalState(formInvalid(fieldErrors));
      return;
    }

    submittedValues.current = values;
    setLocalState(IDLE_FORM_STATE);
    startTransition(() => formAction(formData));
  }

  /** Give this as `ref` to the element that should receive focus after a submit. */
  function focusResultRef(element: HTMLElement | null) {
    resultElement.current = element;
  }

  return { state, values, formAction, pending, handleSubmit, focusResultRef };
}
