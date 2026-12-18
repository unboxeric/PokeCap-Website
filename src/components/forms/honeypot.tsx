import { useId } from "react";
import { HONEYPOT_FIELD } from "@/lib/forms/form-data";

/**
 * The spam trap every public form carries. People never meet it: it is moved
 * off screen, hidden from screen readers and skipped by the Tab key, and
 * browsers and password managers are told not to fill it in. A script that
 * fills in every input it finds does fill it, and the server action then
 * drops that submit (see isHoneypotFilled in src/lib/forms/form-data.ts).
 *
 * It is not `display: none` on purpose, because many bots skip those.
 */
export function Honeypot() {
  const id = useId();
  return (
    <div aria-hidden="true" className="visually-hidden">
      <label htmlFor={id}>Leave this field empty</label>
      <input
        id={id}
        type="text"
        name={HONEYPOT_FIELD}
        defaultValue=""
        tabIndex={-1}
        autoComplete="off"
        data-1p-ignore="true"
        data-lpignore="true"
        data-form-type="other"
      />
    </div>
  );
}
