import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FieldShellProps {
  label: string;
  /** Helper text shown under the control and announced with it. */
  hint?: ReactNode;
  /** Validation message. When set the control is marked invalid. */
  error?: string | null;
  /** Adds "(optional)" to the label. Required is the default expectation. */
  optional?: boolean;
  className?: string;
}

/**
 * Every control gets the ink focus ring. The lagoon ring from `.input:focus-visible`
 * in globals.css is too pale on paper and glass (about 2.4:1); a focus ring needs 3:1.
 */
const controlClass = "input focus-visible:outline-ink";

function useFieldIds(explicitId?: string) {
  const generated = useId();
  const id = explicitId ?? generated;
  return { id, hintId: `${id}-hint`, errorId: `${id}-error` };
}

function describedBy(hint: ReactNode, error: string | null | undefined, hintId: string, errorId: string) {
  return [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
}

function FieldShell({
  id,
  hintId,
  errorId,
  label,
  hint,
  error,
  optional,
  className,
  children,
}: FieldShellProps & { id: string; hintId: string; errorId: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
        {optional ? <span className="text-ink-soft font-normal"> (optional)</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
      {/* Tied to the control with aria-describedby. The form's own summary is the one live announcement. */}
      <p id={errorId} className="field-error" hidden={!error}>
        {error}
      </p>
    </div>
  );
}

type InputFieldProps = FieldShellProps & Omit<ComponentProps<"input">, "className"> & { inputClassName?: string };

export function InputField({ label, hint, error, optional, className, inputClassName, id, ...props }: InputFieldProps) {
  const ids = useFieldIds(id);
  return (
    <FieldShell {...ids} label={label} hint={hint} error={error} optional={optional} className={className}>
      <input
        id={ids.id}
        className={cn(controlClass, inputClassName)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint, error, ids.hintId, ids.errorId)}
        required={!optional}
        {...props}
      />
    </FieldShell>
  );
}

type TextareaFieldProps = FieldShellProps & Omit<ComponentProps<"textarea">, "className"> & { inputClassName?: string };

export function TextareaField({
  label,
  hint,
  error,
  optional,
  className,
  inputClassName,
  id,
  ...props
}: TextareaFieldProps) {
  const ids = useFieldIds(id);
  return (
    <FieldShell {...ids} label={label} hint={hint} error={error} optional={optional} className={className}>
      <textarea
        id={ids.id}
        className={cn(controlClass, inputClassName)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint, error, ids.hintId, ids.errorId)}
        required={!optional}
        {...props}
      />
    </FieldShell>
  );
}

type SelectFieldProps = FieldShellProps &
  Omit<ComponentProps<"select">, "className"> & { inputClassName?: string; children: ReactNode };

export function SelectField({
  label,
  hint,
  error,
  optional,
  className,
  inputClassName,
  id,
  children,
  ...props
}: SelectFieldProps) {
  const ids = useFieldIds(id);
  return (
    <FieldShell {...ids} label={label} hint={hint} error={error} optional={optional} className={className}>
      <select
        id={ids.id}
        className={cn(controlClass, inputClassName)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint, error, ids.hintId, ids.errorId)}
        required={!optional}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  );
}
