"use client";

import { useState } from "react";
import { SubmitButton } from "@/components/forms/form-parts";
import { useFormSubmission } from "@/components/forms/use-form-submission";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { siteConfig } from "@/config/site";
import { updateSellRequest } from "@/lib/admin/actions";
import { centsToDollarsInput } from "@/lib/admin/money";
import { ADMIN_LIMITS, SELL_RECORD_FIELDS, sellRecordSchema } from "@/lib/admin/schemas";
import {
  SUBMISSION_STATUSES,
  SUBMISSION_STATUS_INFO,
  isSubmissionStatus,
  type SubmissionStatus,
} from "@/lib/admin/statuses";
import { fieldProblems } from "@/lib/forms/schemas";
import { FormResult, type FieldRef } from "./form-result";

const FIELDS: readonly FieldRef[] = SELL_RECORD_FIELDS.map((name) => ({ name, id: `sell-${name}` }));

interface SellRecordFormProps {
  id: string;
  status: SubmissionStatus;
  offerCents: number | null;
  adminNotes: string | null;
}

/**
 * The owner's own records on a sell request: where it has got to, what was
 * offered and private notes. None of it is ever shown to the public.
 */
export function SellRecordForm({ id, status, offerCents, adminNotes }: SellRecordFormProps) {
  const { state, values, formAction, pending, handleSubmit, focusResultRef } = useFormSubmission({
    action: updateSellRequest,
    fieldNames: SELL_RECORD_FIELDS,
    validate: (submitted) => fieldProblems(sellRecordSchema, submitted),
  });
  const errors = state.fieldErrors ?? {};

  const sentBack = values.status && isSubmissionStatus(values.status) ? values.status : null;
  // Kept in state only so the line under the list can explain the step that is picked.
  const [picked, setPicked] = useState<SubmissionStatus>(sentBack ?? status);

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="[overflow-wrap:anywhere]">
      <input type="hidden" name="id" value={id} />
      <FormResult state={state} fields={FIELDS} focusRef={focusResultRef} />

      <div className="grid grid-cols-1 gap-4">
        <SelectField
          id="sell-status"
          name="status"
          label="Status"
          value={picked}
          onChange={(event) => {
            if (isSubmissionStatus(event.target.value)) setPicked(event.target.value);
          }}
          hint={SUBMISSION_STATUS_INFO[picked].hint}
          error={errors.status}
        >
          {SUBMISSION_STATUSES.map((value) => (
            <option key={value} value={value}>
              {SUBMISSION_STATUS_INFO[value].label}
            </option>
          ))}
        </SelectField>

        <InputField
          id="sell-offer"
          name="offer"
          label={`Your offer, in dollars (${siteConfig.currency})`}
          optional
          inputMode="decimal"
          hint="For your own records, for example 250 or 249.50. Leave empty if you have not made an offer."
          defaultValue={values.offer ?? centsToDollarsInput(offerCents)}
          error={errors.offer}
          autoComplete="off"
          inputClassName="max-w-[14rem] tabular"
        />

        <TextareaField
          id="sell-admin_notes"
          name="admin_notes"
          label="Private notes"
          optional
          rows={5}
          hint="Only people who can sign in here see these."
          maxLength={ADMIN_LIMITS.notes}
          defaultValue={values.admin_notes ?? adminNotes ?? ""}
          error={errors.admin_notes}
        />
      </div>

      <div className="mt-5">
        <SubmitButton
          pending={pending}
          label="Save"
          pendingLabel="Saving"
          pendingAnnouncement="Saving your records for this sell request"
          size="md"
        />
      </div>
    </form>
  );
}
