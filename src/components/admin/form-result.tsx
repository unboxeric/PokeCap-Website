"use client";

import type { MouseEvent } from "react";
import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import type { FormState } from "@/lib/forms/form-state";
import { plural } from "@/lib/utils";

export interface FieldRef {
  /** Input name, as used in FormState.fieldErrors. */
  name: string;
  /** The input's id, so each problem can link to its field. */
  id: string;
}

/**
 * What happened after saving, at the top of an admin form: a green
 * confirmation, or what went wrong with a link to each field that needs
 * another look. It receives keyboard focus (through `focusRef`), so the
 * result is read out and is where a keyboard user carries on from.
 */
export function FormResult({
  state,
  fields,
  focusRef,
}: {
  state: FormState;
  fields: readonly FieldRef[];
  focusRef: (element: HTMLElement | null) => void;
}) {
  if (state.status === "idle") return null;

  if (state.status === "success") {
    return (
      <p
        ref={focusRef}
        tabIndex={-1}
        role="status"
        className="mb-5 flex scroll-mt-28 gap-2.5 rounded-2xl border-2 border-leaf bg-leaf-soft px-3.5 py-2.5 font-semibold"
      >
        <CheckCircleIcon aria-hidden="true" weight="fill" className="mt-0.5 size-5 shrink-0 text-leaf" />
        {state.message ?? "Saved."}
      </p>
    );
  }

  const fieldErrors = state.fieldErrors ?? {};
  const problems = fields.filter((field) => fieldErrors[field.name]);

  function goToField(event: MouseEvent<HTMLAnchorElement>, id: string) {
    const field = document.getElementById(id);
    if (!field) return; // fall back to the plain #link
    event.preventDefault();
    field.focus();
  }

  return (
    <div
      ref={focusRef}
      tabIndex={-1}
      className="mb-5 scroll-mt-28 rounded-2xl border-2 border-berry bg-berry-soft px-3.5 py-3"
    >
      <div role="alert" className="flex gap-2.5">
        <WarningCircleIcon aria-hidden="true" weight="fill" className="mt-0.5 size-5 shrink-0 text-berry" />
        <div className="min-w-0">
          {problems.length > 0 ? (
            <>
              <p className="font-bold">
                {problems.length === 1
                  ? "Nothing was saved yet: one field needs another look"
                  : `Nothing was saved yet: ${plural(problems.length, "field")} need another look`}
              </p>
              <ul className="mt-1 flex flex-col">
                {problems.map((field) => (
                  <li key={field.name}>
                    <a
                      className="link inline-flex min-h-11 items-center decoration-berry"
                      href={`#${field.id}`}
                      onClick={(event) => goToField(event, field.id)}
                    >
                      {fieldErrors[field.name]}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <p className="font-bold">Nothing was saved</p>
              <p>{state.message ?? "Something went wrong. Please try again."}</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
