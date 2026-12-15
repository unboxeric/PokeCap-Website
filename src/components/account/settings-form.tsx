"use client";

import { useId } from "react";
import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { SubmitButton, WithEmailLink } from "@/components/forms/form-parts";
import { useFormSubmission } from "@/components/forms/use-form-submission";
import { InputField } from "@/components/ui/field";
import { updateAccountSettings } from "@/lib/account/actions";
import { DISPLAY_NAME_MAX, SETTINGS_FIELDS, settingsProblems } from "@/lib/account/schema";
import type { Profile } from "@/lib/account/types";

const NAME_FIELD_ID = "settings-display_name";

interface SettingsFormProps {
  profile: Pick<Profile, "displayName" | "marketingOptIn">;
  /** The server action that saves the form. Only replaced in tests and previews. */
  action?: typeof updateAccountSettings;
}

/**
 * The two things a customer can change about their profile here: the name we
 * greet them with, and whether they want our news by email. Works without
 * JavaScript; with it, a slip is caught before anything is sent.
 */
export function SettingsForm({ profile, action = updateAccountSettings }: SettingsFormProps) {
  const { state, values, formAction, pending, handleSubmit, focusResultRef } = useFormSubmission({
    action,
    fieldNames: SETTINGS_FIELDS,
    validate: settingsProblems,
  });
  const errors = state.fieldErrors ?? {};
  const optInHintId = useId();

  // After a failed submit without JavaScript, the server hands back what was typed.
  const returned = "display_name" in values;
  const name = returned ? values.display_name : (profile.displayName ?? "");
  const optedIn = returned ? values.marketing_opt_in === "on" : profile.marketingOptIn;

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      {state.status === "error" ? (
        // Receives keyboard focus after a failed save, and is announced.
        <div
          ref={focusResultRef}
          tabIndex={-1}
          className="mb-6 scroll-mt-28 rounded-2xl border-[length:var(--outline-width)] border-berry bg-berry-soft p-4 sm:p-5"
        >
          <div role="alert" className="flex gap-3">
            <WarningCircleIcon aria-hidden="true" weight="fill" className="mt-0.5 size-6 shrink-0 text-berry" />
            <div className="min-w-0">
              <h3 className="display-sm">Your settings were not saved</h3>
              <p className="mt-1">
                {errors.display_name ? (
                  <a className="link inline-block py-1 decoration-berry" href={`#${NAME_FIELD_ID}`}>
                    {errors.display_name}
                  </a>
                ) : (
                  <WithEmailLink text={state.message ?? "Something went wrong. Please try again."} />
                )}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <InputField
        id={NAME_FIELD_ID}
        name="display_name"
        label="Your name"
        optional
        hint="We use it to greet you on the site. Leave it empty if you would rather we did not."
        autoComplete="name"
        autoCapitalize="words"
        maxLength={DISPLAY_NAME_MAX}
        defaultValue={name}
        error={errors.display_name}
        className="max-w-md"
      />

      <div className="mt-6">
        {/* The whole row is the label, so the tick box has a large target. */}
        <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
          <input
            type="checkbox"
            name="marketing_opt_in"
            defaultChecked={optedIn}
            aria-describedby={optInHintId}
            className="mt-0.5 size-6 shrink-0 cursor-pointer rounded-md accent-teal-deep"
          />
          <span className="font-bold">Send me PokeCap news by email</span>
        </label>
        <p id={optInHintId} className="field-hint pl-9">
          You can change your mind here at any time.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <SubmitButton
          pending={pending}
          label="Save settings"
          pendingLabel="Saving"
          pendingAnnouncement="Saving your settings"
          size="md"
        />
        {state.status === "success" ? (
          <p ref={focusResultRef} tabIndex={-1} role="status" className="flex items-center gap-2 rounded-lg font-bold">
            <CheckCircleIcon aria-hidden="true" weight="fill" className="size-6 shrink-0 text-leaf" />
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
