/**
 * Link checks for the schedule. Pure functions, no "server-only" import.
 */

/**
 * Returns the address only if it is a well-formed https link, otherwise null.
 *
 * An event's link was typed in by a person and stored in the database, so it
 * is checked again here, right before it becomes something a visitor can
 * click. This keeps out "javascript:" and other schemes.
 */
export function httpsUrl(value: string | null | undefined): string | null {
  const text = value?.trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

const SOCIAL_LABELS = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  whatnot: "Whatnot",
} as const;

export interface SocialLink {
  key: string;
  label: string;
  href: string;
}

/**
 * The social networks that have an address filled in under `social` in
 * src/config/site.ts. A network with an empty address is left out.
 */
export function socialLinks(social: Readonly<Record<string, string>>): SocialLink[] {
  const links: SocialLink[] = [];
  for (const [key, label] of Object.entries(SOCIAL_LABELS)) {
    const href = httpsUrl(social[key]);
    if (href) links.push({ key, label, href });
  }
  return links;
}
