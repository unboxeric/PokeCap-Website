import "server-only";
import { connection } from "next/server";
import { requireAdmin, type AdminSession } from "@/lib/auth/session";

/**
 * The first line of every admin page's data component:
 *
 *   const admin = await adminPage("/admin/messages");
 *
 * It does two things. `connection()` tells Next.js that this part of the page
 * is worked out fresh for each request (admin pages are never prerendered or
 * cached, and may read the clock). `requireAdmin()` then checks who is
 * asking: a signed-out visitor is sent to sign in and brought back to
 * `returnTo`, and anybody who is not an admin gets a 404.
 *
 * The admin layout checks too, but a layout is not re-run on every
 * navigation, so each page must make its own check. The data functions in
 * ./queries.ts ask for the session this returns, which makes it hard to read
 * data without having checked.
 *
 * It reads the request, so call it inside <Suspense>.
 */
export async function adminPage(returnTo: string): Promise<AdminSession> {
  await connection();
  return requireAdmin(returnTo);
}
