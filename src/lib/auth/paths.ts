/** Addresses used by sign-in. Only the owner (and any staff they add) signs in; visitors never need to. */
export const SIGN_IN_PATH = "/sign-in";
export const ADMIN_HOME = "/admin";

/** Only allow same-site paths as a post-sign-in destination (no open redirects). */
export function safeReturnPath(path: string | null | undefined, fallback: string = ADMIN_HOME): string {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
  return path;
}

/**
 * Where to send someone after they sign in, read from the "redirect_url" part
 * of the address. Anybody can put anything there, so it is only honoured when
 * it is a path on this site; sending people back to the sign-in page itself
 * would go round in a circle, so that falls back too.
 */
export function returnPathFrom(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  const path = safeReturnPath(raw);
  const pointsAtSignIn =
    path === SIGN_IN_PATH || path.startsWith(`${SIGN_IN_PATH}/`) || path.startsWith(`${SIGN_IN_PATH}?`);
  return pointsAtSignIn ? ADMIN_HOME : path;
}
