import "server-only";
import { auth, currentUser, type User } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { ADMIN_HOME, SIGN_IN_PATH, safeReturnPath } from "./paths";
import { isDevPreview, serverEnv, serverFeatures } from "@/lib/env.server";

/**
 * The single server-side entry point for "who is making this request?".
 *
 * Visitors never sign in on this site. Sign-in exists only so the owner (and
 * any staff they add) can open the admin area. Every admin page, route
 * handler and server action goes through here, never through Clerk directly,
 * for two reasons:
 *   1. the site keeps working (signed out) when Clerk has no keys yet;
 *   2. the admin rule lives in exactly one place.
 *
 * These functions read the request, so under Cache Components they must be
 * called inside a <Suspense> boundary and never inside a "use cache" function.
 */

export type Role = "admin" | "staff";

export interface Session {
  userId: string | null;
  isAuthenticated: boolean;
  role: Role | null;
  /**
   * True for role "admin" in Clerk public metadata, a user ID listed in
   * ADMIN_USER_IDS, or a verified primary email listed in ADMIN_EMAILS.
   */
  isAdmin: boolean;
}

export type AdminSession = Session & { userId: string; isAuthenticated: true; isAdmin: true };

const SIGNED_OUT: Session = { userId: null, isAuthenticated: false, role: null, isAdmin: false };

/**
 * Wrapped in React's cache(), so the admin layout and the page inside it share
 * one answer per page view. (In Server Actions and Route Handlers cache() does
 * nothing, so every call there reads the session afresh.)
 */
export const getSession = cache(async (): Promise<Session> => {
  if (!serverFeatures.clerk) return SIGNED_OUT;

  const state = await auth();
  if (!state.isAuthenticated || !state.userId) return SIGNED_OUT;

  const claimed = state.sessionClaims?.metadata?.role;
  const role: Role | null = claimed === "admin" || claimed === "staff" ? claimed : null;

  // Cheapest checks first: the email check may have to ask Clerk's servers.
  const isAdmin =
    role === "admin" || serverEnv.adminUserIds.includes(state.userId) || (await hasAdminEmail(state.userId));

  return { userId: state.userId, isAuthenticated: true, role, isAdmin };
});

/**
 * Looking up an account's email is a call to Clerk's servers, and Clerk allows
 * only so many of those a minute. Asking on every request would let anyone who
 * signs up use them all by reloading /admin, and the owner would then be
 * turned away too (the check below says no whenever Clerk cannot be asked).
 * So each account's answer is remembered for a few minutes, for a limited
 * number of accounts, on each server.
 *
 * The price: a change made in Clerk (a new primary email, say) can take up to
 * five minutes to count. A change to ADMIN_EMAILS needs a redeploy, which
 * starts with nothing remembered.
 */
const EMAIL_CHECK_REMEMBER_MS = 5 * 60_000;
const EMAIL_CHECK_MAX_ACCOUNTS = 2_000;
const emailChecks = new Map<string, { isAdmin: boolean; until: number }>();

/**
 * Is the signed-in account's primary email on the ADMIN_EMAILS list?
 *
 * Only a VERIFIED address counts: otherwise anyone could sign up claiming the
 * owner's address. If Clerk cannot be asked, the answer is no, and it is not
 * remembered, so the next request asks again.
 */
async function hasAdminEmail(userId: string): Promise<boolean> {
  if (serverEnv.adminEmails.length === 0) return false;

  // Reading the clock is fine here: auth() has already read the request.
  const now = Date.now();
  const remembered = emailChecks.get(userId);
  if (remembered && remembered.until > now) return remembered.isAdmin;

  let user: User | null;
  try {
    user = await currentUser();
  } catch {
    return false; // Clerk could not be asked: no for now, and not remembered.
  }
  if (!user) return false;

  const email = user.primaryEmailAddress;
  const isAdmin =
    email?.verification?.status === "verified" &&
    serverEnv.adminEmails.includes(email.emailAddress.trim().toLowerCase());

  // Re-insert so the Map keeps the most recently checked accounts last, then trim the oldest.
  emailChecks.delete(userId);
  emailChecks.set(userId, { isAdmin, until: now + EMAIL_CHECK_REMEMBER_MS });
  if (emailChecks.size > EMAIL_CHECK_MAX_ACCOUNTS) {
    const oldest = emailChecks.keys().next().value;
    if (oldest !== undefined) emailChecks.delete(oldest);
  }
  return isAdmin;
}

/** True only in the local development preview described in src/lib/env.server.ts. */
export function isAdminPreview(): boolean {
  return isDevPreview;
}

const PREVIEW_ADMIN: AdminSession = { userId: "preview_admin", isAuthenticated: true, role: "admin", isAdmin: true };

/**
 * For admin pages. A signed-out visitor is sent to the sign-in page and then
 * back to where they were going. Someone who is signed in but is not an admin
 * gets a 404, exactly as if the page did not exist.
 */
export async function requireAdmin(returnTo: string = ADMIN_HOME): Promise<AdminSession> {
  if (isAdminPreview()) return PREVIEW_ADMIN;
  const session = await getSession();
  if (!session.isAuthenticated || !session.userId) {
    // Without Clerk nobody can sign in, so there is nothing to send them to.
    if (!serverFeatures.clerk) notFound();
    redirect(`${SIGN_IN_PATH}?redirect_url=${encodeURIComponent(safeReturnPath(returnTo))}`);
  }
  if (!session.isAdmin) notFound();
  return session as AdminSession;
}

/**
 * For server actions and route handlers, which must re-check authorisation on
 * every call (they are public HTTP endpoints). Returns null instead of
 * redirecting so the caller can answer with an error.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  if (isAdminPreview()) return PREVIEW_ADMIN;
  const session = await getSession();
  return session.isAuthenticated && session.userId && session.isAdmin ? (session as AdminSession) : null;
}
