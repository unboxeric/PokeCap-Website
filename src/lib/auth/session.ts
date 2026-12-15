import "server-only";
import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { serverEnv, serverFeatures } from "@/lib/env.server";

/**
 * The single server-side entry point for "who is making this request?".
 *
 * Every page, route handler and server action that needs the signed-in user
 * goes through here, never through Clerk directly, for two reasons:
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
  /** True for role "admin" in Clerk public metadata, or a user ID listed in ADMIN_USER_IDS. */
  isAdmin: boolean;
  /** Clerk session token, used as the bearer for row-level-security queries. */
  getToken: () => Promise<string | null>;
}

export type SignedInSession = Session & { userId: string; isAuthenticated: true };

const SIGNED_OUT: Session = {
  userId: null,
  isAuthenticated: false,
  role: null,
  isAdmin: false,
  getToken: async () => null,
};

export async function getSession(): Promise<Session> {
  if (!serverFeatures.clerk) return SIGNED_OUT;

  const state = await auth();
  if (!state.isAuthenticated || !state.userId) return SIGNED_OUT;

  const claimed = state.sessionClaims?.metadata?.role;
  const role: Role | null = claimed === "admin" || claimed === "staff" ? claimed : null;

  return {
    userId: state.userId,
    isAuthenticated: true,
    role,
    isAdmin: role === "admin" || serverEnv.adminUserIds.includes(state.userId),
    getToken: () => state.getToken(),
  };
}

/** Only allow same-site paths as a post-sign-in destination (no open redirects). */
export function safeReturnPath(path: string | null | undefined, fallback = "/account"): string {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
  return path;
}

/** For pages: sends signed-out visitors to the sign-in page, then back again. */
export async function requireUser(returnTo = "/account"): Promise<SignedInSession> {
  const session = await getSession();
  if (!session.isAuthenticated || !session.userId) {
    redirect(`/sign-in?redirect_url=${encodeURIComponent(safeReturnPath(returnTo))}`);
  }
  return session as SignedInSession;
}

/**
 * Local preview of the admin area, for development only.
 *
 * It is on only when ALL of these hold: the app runs under `next dev`,
 * ADMIN_DEMO_PREVIEW=1 is set, Clerk is not configured and no database secret
 * key is configured. In that state there are no real accounts and no real
 * data to protect, and admin pages show sample data. It can never be on in a
 * production build (Vercel always builds with NODE_ENV=production).
 */
export function isAdminPreview(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.ADMIN_DEMO_PREVIEW === "1" &&
    !serverFeatures.clerk &&
    !serverFeatures.supabaseAdmin
  );
}

const PREVIEW_ADMIN: SignedInSession = {
  userId: "preview_admin",
  isAuthenticated: true,
  role: "admin",
  isAdmin: true,
  getToken: async () => null,
};

/**
 * For admin pages: anyone who is not an admin gets a 404, so the admin area
 * does not reveal that it exists.
 */
export async function requireAdmin(): Promise<SignedInSession> {
  if (isAdminPreview()) return PREVIEW_ADMIN;
  const session = await getSession();
  if (!session.isAuthenticated || !session.userId || !session.isAdmin) notFound();
  return session as SignedInSession;
}

/**
 * For server actions and route handlers, which must re-check authorisation on
 * every call (they are public HTTP endpoints). Returns null instead of
 * redirecting so the caller can answer with an error.
 */
export async function getAdminSession(): Promise<SignedInSession | null> {
  if (isAdminPreview()) return PREVIEW_ADMIN;
  const session = await getSession();
  return session.isAuthenticated && session.userId && session.isAdmin ? (session as SignedInSession) : null;
}

export async function getUserSession(): Promise<SignedInSession | null> {
  const session = await getSession();
  return session.isAuthenticated && session.userId ? (session as SignedInSession) : null;
}
