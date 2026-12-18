/**
 * Link building for the admin area. Pure functions, no "server-only" import.
 *
 * Everything a visitor typed is untrusted. A link they supplied is only made
 * clickable when it is a plain https address, and their text is never put
 * into the body or the subject of an email link.
 */

/** The address only if it is a well-formed https link without sign-in details in it; otherwise null. */
export function safeHttpsHref(value: string | null | undefined): string | null {
  const text = value?.trim();
  if (!text || /\s/.test(text)) return null;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".")) return null;
    return url.href;
  } catch {
    return null;
  }
}

/**
 * A deliberately narrow idea of an email address: the everyday shape and
 * nothing that could add extra recipients or headers to a mailto link
 * (no commas, semicolons, question marks, ampersands, percent signs or spaces).
 */
const PLAIN_EMAIL = /^([A-Za-z0-9._+'-]{1,64})@((?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63})$/;

/**
 * A "reply by email" link, or null when the stored address is not a plain
 * one (the page then shows the address as text to copy by hand).
 *
 * The subject is always wording of our own, passed through
 * encodeURIComponent. There is no body: nothing a visitor wrote goes into
 * the link.
 */
export function replyMailto(email: string | null | undefined, subject: string): string | null {
  const match = PLAIN_EMAIL.exec(email?.trim() ?? "");
  if (!match) return null;
  const [, local, domain] = match;
  return `mailto:${encodeURIComponent(local!)}@${domain!.toLowerCase()}?subject=${encodeURIComponent(subject)}`;
}
