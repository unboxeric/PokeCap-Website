"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { track } from "@/lib/analytics/track";
import { submitSellRequest } from "@/lib/forms/actions";
import { COLLECTION_TYPES, PAYOUT_OPTIONS } from "@/lib/forms/options";
import { FORM_LIMITS, SELL_FIELDS, fieldProblems, sellSchema } from "@/lib/forms/schemas";
import {
  ErrorSummary,
  FormSuccess,
  NotConnectedNotice,
  StartOverButton,
  SubmitButton,
  type FormFieldRef,
} from "./form-parts";
import { Honeypot } from "./honeypot";
import { useFormSubmission } from "./use-form-submission";

const FIELDS: readonly FormFieldRef[] = SELL_FIELDS.map((name) => ({ name, id: `sell-${name}` }));

interface SellFormProps {
  /** False in demo mode, when there is no database to save requests in yet. */
  connected: boolean;
}

/** The "sell us your cards" request form. Works without JavaScript. */
export function SellForm({ connected }: SellFormProps) {
  // "Tell us about more cards" swaps in a brand new form by changing this key.
  const [round, setRound] = useState(0);
  return <SellFormFields key={round} connected={connected} startOver={() => setRound(round + 1)} fresh={round > 0} />;
}

function SellFormFields({ connected, startOver, fresh }: SellFormProps & { startOver: () => void; fresh: boolean }) {
  const { state, values, formAction, pending, handleSubmit, focusResultRef } = useFormSubmission({
    action: submitSellRequest,
    fieldNames: SELL_FIELDS,
    validate: (submitted) => fieldProblems(sellSchema, submitted),
    onSuccess: (submitted) =>
      track("sell_request_submitted", {
        collection_type: submitted?.collection_type,
        preferred_payout: submitted?.preferred_payout,
        has_photo_link: submitted ? submitted.photo_link.trim() !== "" : undefined,
      }),
  });
  const errors = state.fieldErrors ?? {};

  const firstField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (fresh) firstField.current?.focus();
  }, [fresh]);

  if (state.status === "success") {
    return (
      <FormSuccess title="Request sent" message={state.message} focusRef={focusResultRef}>
        <StartOverButton path="/sell" label="Tell us about more cards" onStartOver={startOver} />
      </FormSuccess>
    );
  }

  return (
    // overflow-wrap: a long word (a web address in a message, say) breaks instead of pushing the page sideways on a phone.
    <form action={formAction} onSubmit={handleSubmit} noValidate className="relative [overflow-wrap:anywhere]">
      {connected ? null : <NotConnectedNotice what="your request will not reach us" />}
      <ErrorSummary state={state} fields={FIELDS} focusRef={focusResultRef} />

      <p className="mb-5 text-[0.95rem] text-ink-soft">Every field is needed unless it says optional.</p>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <InputField
          ref={firstField}
          id="sell-name"
          name="name"
          label="Your name"
          autoComplete="name"
          autoCapitalize="words"
          maxLength={FORM_LIMITS.name}
          defaultValue={values.name}
          error={errors.name}
        />
        <InputField
          id="sell-email"
          name="email"
          type="email"
          label="Email address"
          hint="Our reply goes here."
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={FORM_LIMITS.email}
          defaultValue={values.email}
          error={errors.email}
        />
        <SelectField
          id="sell-collection_type"
          name="collection_type"
          label="What would you like to sell?"
          defaultValue={values.collection_type ?? ""}
          error={errors.collection_type}
        >
          <option value="">Choose one</option>
          {COLLECTION_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </SelectField>
        <InputField
          id="sell-estimated_count"
          name="estimated_count"
          type="text"
          label="Roughly how many cards or items?"
          hint="A whole number. A guess is fine."
          inputMode="numeric"
          pattern="[0-9 ,]*"
          autoComplete="off"
          maxLength={12}
          defaultValue={values.estimated_count}
          error={errors.estimated_count}
        />
        <TextareaField
          id="sell-description"
          name="description"
          label="Tell us about the cards"
          hint={
            <>
              Which sets or years, the cards you think are the best, and the condition they are in. Up to{" "}
              {FORM_LIMITS.description.toLocaleString("en-US")} characters. The{" "}
              {/* A new tab, so what has been typed so far is not lost by following the link. */}
              <Link href="/condition-guide" target="_blank" className="link">
                condition guide (opens in a new tab)
              </Link>{" "}
              explains the words we use.
            </>
          }
          rows={6}
          className="sm:col-span-2"
          defaultValue={values.description}
          error={errors.description}
        />
        <InputField
          id="sell-photo_link"
          name="photo_link"
          type="url"
          label="Link to photos"
          optional
          hint="One link starting with https:// to a shared album or folder that anyone with the link can open."
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={FORM_LIMITS.photoLink}
          className="sm:col-span-2"
          defaultValue={values.photo_link}
          error={errors.photo_link}
        />
        <SelectField
          id="sell-preferred_payout"
          name="preferred_payout"
          label="How would you prefer to be paid?"
          hint="Just a preference for now. We agree the details with you by email."
          className="sm:col-span-2"
          defaultValue={values.preferred_payout || PAYOUT_OPTIONS[0].value}
          error={errors.preferred_payout}
        >
          {PAYOUT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectField>
      </div>

      <Honeypot />

      <div className="mt-6">
        <SubmitButton
          pending={pending}
          label="Send request"
          pendingLabel="Sending"
          pendingAnnouncement="Sending your request"
        />
      </div>
    </form>
  );
}
