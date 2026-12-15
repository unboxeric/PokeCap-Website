import "server-only";
import { safeReturnPath } from "@/lib/auth/session";
import { ACCOUNT_HOME, SIGN_IN_PATH, SIGN_UP_PATH } from "./nav";

/**
 * Where to send someone after they sign in or sign up, read from the
 * "redirect_url" part of the address.
 *
 * The value comes from the address bar, so anybody can put anything there.
 * It is only ever honoured through safeReturnPath(), which accepts a path on
 * this site and nothing else, so a crafted link cannot bounce a customer to
 * another website after they sign in. Sending people back to the sign-in
 * pages themselves would go round in a circle, so those fall back as well.
 */
export function returnPathFrom(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  const path = safeReturnPath(raw, ACCOUNT_HOME);
  const pointsAtSignIn = [SIGN_IN_PATH, SIGN_UP_PATH].some(
    (page) => path === page || path.startsWith(`${page}/`) || path.startsWith(`${page}?`),
  );
  return pointsAtSignIn ? ACCOUNT_HOME : path;
}
