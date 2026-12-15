/**
 * Cleaning for text the owner types into the admin forms. Pure functions, no
 * "server-only" import, so they can be unit tested.
 *
 * The same rules as the public forms (src/lib/forms/schemas.ts): one-line
 * answers may not carry line breaks or hidden control characters, longer text
 * may carry line breaks and tabs only.
 */

/** The code points below are spelled as numbers, so no invisible character has to live in this file. */
const point = (code: number) => String.fromCodePoint(code);
/** Control characters, Unicode line separators and direction-override marks. */
const HIDDEN_IN_LINE = new RegExp(
  `[\\p{Cc}${point(0x2028)}${point(0x2029)}${point(0x202a)}-${point(0x202e)}${point(0x2066)}-${point(0x2069)}]`,
  "u",
);
/** In longer text, line breaks and tabs are fine; every other control character is not. */
const HIDDEN_IN_TEXT = /[^\P{Cc}\n\t]/u;

export const HIDDEN_LINE_MESSAGE = "Remove any line breaks or hidden characters and try again.";
export const HIDDEN_TEXT_MESSAGE = "This text contains hidden control characters. Remove them and try again.";

export function cleanLine(value: string): string {
  return value.normalize("NFC").trim();
}

/** Browsers send line breaks as CR LF; store them as plain LF. */
export function cleanText(value: string): string {
  return value.normalize("NFC").replace(/\r\n?/g, "\n").trim();
}

export function hasHiddenInLine(value: string): boolean {
  return HIDDEN_IN_LINE.test(value);
}

export function hasHiddenInText(value: string): boolean {
  return HIDDEN_IN_TEXT.test(value);
}

const PREVIEW_LENGTH = 110;

/** The start of a longer text on one line, for a list row. */
export function previewOf(text: string, length: number = PREVIEW_LENGTH): string {
  const oneLine = text.replace(/\s+/g, " ").trim();
  return oneLine.length > length ? `${oneLine.slice(0, length).trimEnd()}…` : oneLine;
}
