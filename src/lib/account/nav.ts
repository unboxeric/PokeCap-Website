/** The sections of the account area, in the order they appear in its navigation. */
export const ACCOUNT_SECTIONS = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/wishlist", label: "Wishlist" },
  { href: "/account/sell-requests", label: "Sell requests" },
  { href: "/account/settings", label: "Settings" },
] as const;

export type AccountSection = (typeof ACCOUNT_SECTIONS)[number];

/** Which section an address belongs to: "/account/orders/123" is part of Orders. */
export function isCurrentSection(sectionHref: string, pathname: string): boolean {
  if (sectionHref === "/account") return pathname === "/account";
  return pathname === sectionHref || pathname.startsWith(`${sectionHref}/`);
}

/** Where the sign-in page sends people, and where it lives. */
export const SIGN_IN_PATH = "/sign-in";
export const SIGN_UP_PATH = "/sign-up";
export const ACCOUNT_HOME = "/account";

/** A sign-in link that brings the visitor back to `returnTo` afterwards. */
export function signInHref(returnTo?: string | null): string {
  return returnTo ? `${SIGN_IN_PATH}?redirect_url=${encodeURIComponent(returnTo)}` : SIGN_IN_PATH;
}
