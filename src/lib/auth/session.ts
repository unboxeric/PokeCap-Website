import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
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

export async function getSession(): Promise<Session> {
  if (!serverFeatures.clerk) return SIGNED_OUT;

  const state = await auth();
  if (!state.isAuthenticated || !state.userId) return SIGNED_OUT;

  const claimed = state.sessionClaims?.metadata?.role;
  const role: Role | null = claimed === "admin" || claimed === "staff" ? claimed : null;

  const isAdmin =
    role === "admin" || serverEnv.adminUserIds.includes(state.userId) || (await hasAdminEmail());

  return { userId: state.userId, isAuthenticated: true, role, isAdmin };
}

/**
 * Is the signed-in account's primary email on the ADMIN_EMAILS list?
 *
 * Only a VERIFIED address counts: otherwise anyone could sign up claiming the
 * owner's address. If Clerk cannot be asked, the answer is no.
 */
async function hasAdminEmail(): Promise<boolean> {
  if (serverEnv.adminEmails.length === 0) return false;
  try {
    const email = (await currentUser())?.primaryEmailAddress;
    if (!email || email.verification?.status !== "verified") return false;
    return serverEnv.adminEmails.includes(email.emailAddress.trim().toLowerCase());
  } catch {
    return false;
  }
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
