"use client";

import Link from "next/link";
import { useId } from "react";
import { SubmitButton } from "@/components/forms/form-parts";
import { useFormSubmission } from "@/components/forms/use-form-submission";
import { capClass } from "@/components/ui/button";
import { InputField, TextareaField } from "@/components/ui/field";
import { saveEvent } from "@/lib/admin/actions";
import { EVENT_FIELDS, eventSchema } from "@/lib/admin/event-schema";
import { fieldProblems } from "@/lib/forms/schemas";
import { EVENT_LIMITS, type AdminVendingEvent } from "@/lib/schedule/types";
import { FormResult, type FieldRef } from "./form-result";
import { FormSection } from "./form-section";

const FIELDS: readonly FieldRef[] = EVENT_FIELDS.map((name) => ({ name, id: `event-${name}` }));

interface EventFormProps {
  /** The entry being changed. Leave out to add a new one. */
  event?: AdminVendingEvent;
}

/**
 * The form for one entry on the vending schedule, used both to add an entry
 * and to change one. Slips are caught in the browser straight away; the
 * server checks everything again when it saves.
 */
export function EventForm({ event }: EventFormProps) {
  const { state, values, formAction, pending, handleSubmit, focusResultRef } = useFormSubmission({
    action: saveEvent,
    fieldNames: EVENT_FIELDS,
    validate: (submitted) => fieldProblems(eventSchema, submitted),
  });
  const errors = state.fieldErrors ?? {};
  const publishedHintId = useId();

  // After a failed save without JavaScript the server sends back what was typed; otherwise show what is stored.
  const sentBack = Object.keys(values).length > 0;
  const published = sentBack ? values.published === "on" : (event?.published ?? false);

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="[overflow-wrap:anywhere]">
      {event ? <input type="hidden" name="id" value={event.id} /> : null}
      <FormResult state={state} fields={FIELDS} focusRef={focusResultRef} />

      <div className="flex flex-col gap-4">
        <FormSection title="What and when">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              id="event-title"
              name="title"
              label="Name of the show or market"
              className="sm:col-span-2"
              maxLength={EVENT_LIMITS.title}
              defaultValue={values.title ?? event?.title ?? ""}
              error={errors.title}
              autoComplete="off"
            />
            <InputField
              id="event-starts_on"
              name="starts_on"
              type="date"
              label="Date (first day)"
              defaultValue={values.starts_on ?? event?.startsOn ?? ""}
              error={errors.starts_on}
            />
            <InputField
              id="event-ends_on"
              name="ends_on"
              type="date"
              label="Last day"
              optional
              hint="Only for a show that runs for more than one day."
              defaultValue={values.ends_on ?? event?.endsOn ?? ""}
              error={errors.ends_on}
            />
            <InputField
              id="event-hours"
              name="hours"
              label="Hours"
              optional
              className="sm:col-span-2"
              hint="In your own words, for example: 10am to 4pm."
              maxLength={EVENT_LIMITS.hours}
              defaultValue={values.hours ?? event?.hours ?? ""}
              error={errors.hours}
              autoComplete="off"
            />
          </div>
        </FormSection>

        <FormSection title="Where">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              id="event-venue"
              name="venue"
              label="Venue"
              optional
              hint="The hall, shop or centre."
              maxLength={EVENT_LIMITS.venue}
              defaultValue={values.venue ?? event?.venue ?? ""}
              error={errors.venue}
              autoComplete="off"
            />
            <InputField
              id="event-city"
              name="city"
              label="Town or city"
              optional
              maxLength={EVENT_LIMITS.city}
              defaultValue={values.city ?? event?.city ?? ""}
              error={errors.city}
              autoComplete="off"
            />
          </div>
        </FormSection>

        <FormSection title="Good to know">
          <div className="grid grid-cols-1 gap-4">
            <TextareaField
              id="event-details"
              name="details"
              label="Details"
              optional
              rows={4}
              hint="Anything visitors should know: table number, parking, what to bring."
              maxLength={EVENT_LIMITS.details}
              defaultValue={values.details ?? event?.details ?? ""}
              error={errors.details}
            />
            <InputField
              id="event-link"
              name="link"
              type="url"
              inputMode="url"
              label="Link to the event’s own page"
              optional
              hint="Must start with https://"
              placeholder="https://"
              maxLength={EVENT_LIMITS.link}
              defaultValue={values.link ?? event?.link ?? ""}
              error={errors.link}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
          </div>
        </FormSection>

        <FormSection title="On the website">
          <label
            htmlFor="event-published"
            className="flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border-2 border-pine/25 bg-foam px-3.5 py-3"
          >
            <input
              id="event-published"
              name="published"
              type="checkbox"
              defaultChecked={published}
              aria-describedby={publishedHintId}
              className="mt-0.5 size-6 shrink-0 cursor-pointer"
            />
            <span>
              <span className="font-bold">Show on the website</span>
              <span id={publishedHintId} className="block text-[0.95rem] text-ink-soft">
                Ticked: visitors see it on the schedule page as soon as you save. Unticked: it stays a draft that only
                you can see.
              </span>
            </span>
          </label>
        </FormSection>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <SubmitButton
          pending={pending}
          label={event ? "Save changes" : "Add to the schedule"}
          pendingLabel="Saving"
          pendingAnnouncement="Saving the schedule entry"
          size="md"
        />
        <Link href="/admin/schedule" className={capClass({ tone: "paper" })}>
          {event ? "Back to the list" : "Cancel"}
        </Link>
      </div>
    </form>
  );
}
