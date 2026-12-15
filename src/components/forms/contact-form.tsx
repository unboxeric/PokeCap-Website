"use client";

import { useEffect, useRef, useState } from "react";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { track } from "@/lib/analytics/track";
import { submitContact } from "@/lib/forms/actions";
import { CONTACT_TOPICS } from "@/lib/forms/options";
import { CONTACT_FIELDS, FORM_LIMITS, contactSchema, fieldProblems } from "@/lib/forms/schemas";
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

const FIELDS: readonly FormFieldRef[] = CONTACT_FIELDS.map((name) => ({ name, id: `contact-${name}` }));

interface ContactFormProps {
  /** False in demo mode, when there is no database to save messages in yet. */
  connected: boolean;
}

/** The contact form. Works without JavaScript; with it, slips are caught before anything is sent. */
export function ContactForm({ connected }: ContactFormProps) {
  // "Send another message" swaps in a brand new form by changing this key.
  const [round, setRound] = useState(0);
  return (
    <ContactFormFields key={round} connected={connected} startOver={() => setRound(round + 1)} fresh={round > 0} />
  );
}

function ContactFormFields({
  connected,
  startOver,
  fresh,
}: ContactFormProps & { startOver: () => void; fresh: boolean }) {
  const { state, values, formAction, pending, handleSubmit, focusResultRef } = useFormSubmission({
    action: submitContact,
    fieldNames: CONTACT_FIELDS,
    validate: (submitted) => fieldProblems(contactSchema, submitted),
    onSuccess: (submitted) => track("contact_submitted", { topic: submitted?.topic }),
  });
  const errors = state.fieldErrors ?? {};

  // After "Send another message", start the visitor in the first field.
  const firstField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (fresh) firstField.current?.focus();
  }, [fresh]);

  if (state.status === "success") {
    return (
      <FormSuccess title="Message sent" message={state.message} focusRef={focusResultRef}>
        <StartOverButton path="/contact" label="Send another message" onStartOver={startOver} />
      </FormSuccess>
    );
  }

  return (
    // overflow-wrap: a long word (a web address in a message, say) breaks instead of pushing the page sideways on a phone.
    <form action={formAction} onSubmit={handleSubmit} noValidate className="relative [overflow-wrap:anywhere]">
      {connected ? null : <NotConnectedNotice what="your message will not reach us" />}
      <ErrorSummary state={state} fields={FIELDS} focusRef={focusResultRef} />

      <p className="mb-5 text-[0.95rem] text-ink-soft">Every field is needed unless it says optional.</p>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <InputField
          ref={firstField}
          id="contact-name"
          name="name"
          label="Your name"
          autoComplete="name"
          autoCapitalize="words"
          maxLength={FORM_LIMITS.name}
          defaultValue={values.name}
          error={errors.name}
        />
        <InputField
          id="contact-email"
          name="email"
          type="email"
          label="Email address"
          hint="We only use it to reply to you."
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={FORM_LIMITS.email}
          defaultValue={values.email}
          error={errors.email}
        />
        <SelectField
          id="contact-topic"
          name="topic"
          label="What is it about?"
          defaultValue={values.topic || CONTACT_TOPICS[0].value}
          error={errors.topic}
        >
          {CONTACT_TOPICS.map((topic) => (
            <option key={topic.value} value={topic.value}>
              {topic.label}
            </option>
          ))}
        </SelectField>
        <InputField
          id="contact-order_number"
          name="order_number"
          label="Order number"
          optional
          hint="It starts with PC-, like PC-1A2B3C4D."
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={FORM_LIMITS.orderNumber}
          defaultValue={values.order_number}
          error={errors.order_number}
        />
        <TextareaField
          id="contact-message"
          name="message"
          label="Your message"
          hint={`Up to ${FORM_LIMITS.message.toLocaleString("en-US")} characters.`}
          rows={6}
          className="sm:col-span-2"
          defaultValue={values.message}
          error={errors.message}
        />
      </div>

      <Honeypot />

      <div className="mt-6">
        <SubmitButton
          pending={pending}
          label="Send message"
          pendingLabel="Sending"
          pendingAnnouncement="Sending your message"
        />
      </div>
    </form>
  );
}
